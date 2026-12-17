export function createRecordingStream(video: HTMLVideoElement) {
  const stream =
    video.srcObject instanceof MediaStream ? video.srcObject.clone() : video.captureStream()

  return { stream, dispose: () => stream.getTracks().forEach(track => track.stop()) }
}
