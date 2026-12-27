import * as reader from './pdf.min.mjs'
reader.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs', import.meta.url).href
window.MediPDF = reader
