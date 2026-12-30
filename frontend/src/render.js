let worker

// Preview disables both actions while a render is in flight.
export async function renderPdf({ body, family, faces }) {
  if (new Blob([body]).size > 2 * 1024 * 1024) throw Error('CV exceeds the 2 MiB limit.')
  if (!faces) throw Error('Choose an available font before rendering.')
  let files
  try {
    files = await Promise.all(faces.map(async (face) => {
      const blob = face instanceof File ? face : await face.blob()
      return new Uint8Array(await blob.arrayBuffer())
    }))
  } catch {
    throw Error('Could not read the font. Choose another font or grant access again.')
  }
  return new Promise((resolve, reject) => {
    worker ??= new Worker(new URL('./pdf.worker.js', import.meta.url), { type: 'module' })
    function fail(message) {
      worker.terminate()
      worker = null
      reject(Error(message))
    }
    worker.onerror = () => fail('Could not load the PDF renderer. Try again.')
    worker.onmessage = ({ data }) => {
      if (data.error) return fail(data.error)
      resolve(new Blob([data.pdf], { type: 'application/pdf' }))
    }
    worker.postMessage({ body, family, files }, files.map((file) => file.buffer))
  })
}
