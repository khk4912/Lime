import { storage } from '#imports'
import { useCallback, useEffect, useRef, useState } from 'react'
import { getStreamInfo } from '@/utils/steram_info'
import { createRecordingStream } from '@/utils/recordingStream'
import { remuxMP4 } from '@/utils/remux'
import { sanitizeFileName } from '@/utils/file'

type RecordStatus = 'recording' | 'stopped'

export function useRecord() {
  const [recordStatus, setRecordStatus] = useState<RecordStatus>('stopped')

  const recorderRef = useRef<MediaRecorder | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)

  const stoppingRef = useRef(false)
  const mountedRef = useRef(true)

  const stopWithFinalize = useCallback(async () => {
    const recorder = recorderRef.current
    if (recorder === null || stoppingRef.current) {
      return
    }

    stoppingRef.current = true

    try {
      const info = await _stopRecord(recorder)
      recorderRef.current = null
      videoRef.current = null

      if (mountedRef.current) {
        setRecordStatus('stopped')
      }

      if (info !== null) {
        download(info)
      }
    } catch (error) {
      console.error('Error occurred while stopping recording:', error)
    } finally {
      stoppingRef.current = false
    }
  }, [])

  useEffect(() => {
    const video = videoRef.current
    if (recordStatus !== 'recording' || video === null) {
      return
    }

    const handleEnded = () => {
      void stopWithFinalize()
    }

    video.addEventListener('ended', handleEnded)
    return () => {
      video.removeEventListener('ended', handleEnded)
    }
  }, [recordStatus, stopWithFinalize])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      void stopWithFinalize()
    }
  }, [stopWithFinalize])

  const toggle = () => {
    if (recordStatus === 'recording') {
      void stopWithFinalize()
    } else {
      const video = getDefaultVideoElement()
      const recorder = _startRecord(recorderRef, video)

      if (recorder !== null) {
        videoRef.current = video
        setRecordStatus('recording')
      }
    }
  }

  return {
    recordStatus,
    isRecording: recordStatus === 'recording',
    toggle,
  }
}

function _startRecord(
  recorderRef: React.RefObject<MediaRecorder | null>,
  video: HTMLVideoElement | null
): MediaRecorder | null {
  const streamInfo = getStreamInfo()

  if (video === null) {
    return null
  }

  const isSupportMP4 = checkMP4()

  const videoBitrates = 4000000
  const options: MediaRecorderOptions = {
    mimeType: isSupportMP4 ? 'video/mp4;codecs=avc1,mp4a.40.2' : 'video/webm;codecs=vp9,opus',
    videoBitsPerSecond: videoBitrates,
  }

  const { stream, dispose } = createRecordingStream(video)
  try {
    const recorder = new MediaRecorder(stream, options)
    recorder.recordInfo = {
      streamInfo,
      startDateTime: new Date().getTime(),
      stopDateTime: 0,
      resultBlobURL: '',
      isMP4: isSupportMP4,
    }

    const chunks: Blob[] = []
    recorder.ondataavailable = event => {
      if (event.data.size > 0) chunks.push(event.data)
    }
    recorder.recordingBlob = new Promise<Blob>(resolve => {
      recorder.onstop = () => {
        dispose()
        resolve(new Blob(chunks, { type: recorder.mimeType }))
      }
    })

    recorder.start()
    recorderRef.current = recorder

    return recorder
  } catch (error) {
    dispose()
    throw error
  }
}

async function _stopRecord(recorder: MediaRecorder): Promise<RecordInfo | null> {
  if (recorder.state !== 'inactive') recorder.stop()

  const info = recorder.recordInfo
  const blob = await recorder.recordingBlob
  if (!info || !blob?.size) return null

  info.stopDateTime = Date.now()
  let result = blob
  if (info.isMP4) {
    try {
      result = await remuxMP4(blob)
    } catch (error) {
      console.warn('MP4 remux failed, saving original recording:', error)
    }
  }

  info.resultBlobURL = URL.createObjectURL(result)
  await setRecordInfo(info)
  return info
}

export const setRecordInfo = async (info: RecordInfo): Promise<void> => {
  await storage.setItem<RecordInfo>('local:recordInfo', info)
}

export const getRecordInfo = async (): Promise<RecordInfo | null> => {
  const info = await storage.getItem<RecordInfo>('local:recordInfo')
  return info ?? null
}

/**
 * 사용자의 Chrome 버전을 User-Agent 문자열에서 추출합니다.
 *
 * @returns Chrome 버전
 */
const getChromeVersion = (): number | false => {
  const version = navigator.userAgent.match(/Chrom(?:e|ium)\/([0-9]+)\./)?.[1]
  return version !== undefined ? parseInt(version, 10) : false
}

/**
 * 녹화 기능에서 MP4로 녹화 여부를 확인합니다.
 * (Chrome 128 이상, video/mp4;codecs=avc1,mp4a.40.2 지원 여부, 사용자 설정)
 *
 * @returns MP4 녹화 지원 여부
 */
const checkMP4 = (): boolean => {
  const isAboveChrome128 = Number(getChromeVersion()) >= 128
  const isSupportMP4 = MediaRecorder.isTypeSupported('video/mp4;codecs=avc1,mp4a.40.2')

  return isSupportMP4 && isAboveChrome128
}

function getDefaultVideoElement(): HTMLVideoElement | null {
  const video = document.querySelector('video.vjs-tech')
  return video instanceof HTMLVideoElement ? video : null
}

function download(recordInfo: RecordInfo): void {
  const duration = (recordInfo.stopDateTime - recordInfo.startDateTime) / 1000 - 0.1

  const a = document.createElement('a')
  a.href = recordInfo.resultBlobURL
  a.download = sanitizeFileName(
    `${recordInfo.streamInfo.streamerName}_${duration.toFixed(2)}s.${recordInfo.isMP4 ? 'mp4' : 'webm'}`
  )
  a.click()

  URL.revokeObjectURL(recordInfo.resultBlobURL)
}
