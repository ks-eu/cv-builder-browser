import init, { render_pdf } from './wasm/renderer.js'

self.onmessage = async ({ data: { body, family, files } }) => {
  try {
    await init()
    const pdf = render_pdf(body, family, files)
    self.postMessage({ pdf }, [pdf.buffer])
  } catch (error) {
    self.postMessage({
      error: typeof error === 'string' ? error : 'Could not start the PDF renderer. Try again.',
    })
  }
}
