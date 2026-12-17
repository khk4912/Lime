import {
  BlobSource,
  BufferTarget,
  Conversion,
  Input,
  MP4,
  Mp4OutputFormat,
  Output,
} from 'mediabunny'

export async function remuxMP4(blob: Blob): Promise<Blob> {
  const input = new Input({ formats: [MP4], source: new BlobSource(blob) })

  try {
    const target = new BufferTarget()
    const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target })
    const conversion = await Conversion.init({ input, output, copy: { mode: 'forced' } })

    if (!conversion.isValid || conversion.discardedTracks.length > 0) {
      throw new Error('Cannot copy all recording tracks')
    }

    await conversion.execute()
    if (!target.buffer?.byteLength) {
      throw new Error('Empty MP4 output')
    }

    return new Blob([target.buffer], { type: 'video/mp4' })
  } finally {
    input.dispose()
  }
}
