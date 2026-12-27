// Keep OCR and PDF assets relative to this module, including on project subpaths.
const asset = name => new URL(name, import.meta.url).href
const scripts = {}
export function script(src, mod = false) {
  if (!scripts[src])
    scripts[src] = new Promise((ok, fail) => {
      let el = document.createElement('script')
      el.src = src
      if (mod) el.type = 'module'
      el.onload = ok
      el.onerror = () => {
        delete scripts[src]
        fail(Error('Could not load the local document reader.'))
      }
      document.head.appendChild(el)
    })
  return scripts[src]
}
export async function extract(blob, ext, status) {
  let ocr,
    doc,
    used = false,
    truncated = false
  async function recognize(img) {
    used = true
    status('Reading printed English with OCR…')
    if (!ocr) {
      await script(asset('tesseract.min.js'))
      ocr = await window.Tesseract.createWorker('eng', 1, {
        corePath: asset('tesseract-core-lstm.js'),
        workerPath: asset('worker.min.js'),
        langPath: asset('.'),
        gzip: false,
        workerBlobURL: false,
        cacheMethod: 'none',
        errorHandler: () => {},
      })
    }
    const data = await ocr.recognize(img)
    return data.data.text
  }
  const pages = []
  try {
    if (ext === 'PDF') {
      status('Reading PDF text…')
      await script(asset('readpdf.mjs'), true)
      const pdf = window.MediPDF
      doc = await pdf.getDocument({
        data: new Uint8Array(await blob.arrayBuffer()),
        isEvalSupported: false,
        disableFontFace: true,
        useSystemFonts: true,
        stopAtErrors: true,
        maxImageSize: 13000000,
      }).promise
      truncated = doc.numPages > 5
      for (let i = 1; i <= Math.min(5, doc.numPages); i++) {
        const page = await doc.getPage(i),
          raw = await page.getTextContent(),
          lines = []
        for (const item of raw.items) {
          if (!item.str?.trim()) continue
          let [, , , , x, y] = item.transform
          let row = lines.find((r) => Math.abs(r.y - y) < 2.8)
          if (!row) {
            row = { y, words: [] }
            lines.push(row)
          }
          row.words.push({ x, s: item.str.trim() })
        }
        const txt = lines
          .sort((a, b) => b.y - a.y)
          .map((r) =>
            r.words
              .sort((a, b) => a.x - b.x)
              .map((w) => w.s)
              .join(' '),
          )
          .join('\n')
        if (txt.length > 35) pages.push(txt)
        else {
          const canvas = document.createElement('canvas'),
            v = page.getViewport({ scale: 1 })
          const viewport = page.getViewport({ scale: Math.min(2.5, 2300 / Math.max(v.width, v.height)) })
          canvas.width = viewport.width
          canvas.height = viewport.height
          await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise
          pages.push(await recognize(canvas))
        }
      }
    } else {
      const bm = await createImageBitmap(blob)
      const canvas = document.createElement('canvas'),
        scale = Math.min(2, 2300 / Math.max(bm.width, bm.height))
      canvas.width = bm.width * scale
      canvas.height = bm.height * scale
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(bm, 0, 0, canvas.width, canvas.height)
      bm.close()
      pages.push(await recognize(canvas))
    }
    const text = pages.join('\n').trim()
    return {
      text: text.slice(0, 60000),
      used,
      truncated: truncated || text.length > 60000 || text.split('\n').length > 1600,
    }
  } finally {
    if (ocr) await ocr.terminate()
    if (doc) await doc.destroy()
  }
}
