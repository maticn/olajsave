# Third-party files

Unmodified copies of published packages, served from this site so that the browser does not contact another server for them.
They load only when a user picks a file in the "olajšava pri dohodnini" section.

To verify a file, download the package from npm (`npm pack <package>@<version>`) and compare SHA-256 checksums:
`sha256sum <file>` or, in PowerShell, `Get-FileHash <file>`.

The libraries contain default addresses of public servers for users who do not configure them. Here every path is set
explicitly to this folder (`js/ingest/pdf-reader.js`, `js/ingest/ocr-reader.js`), and the Content-Security-Policy of the
page blocks connections to other servers in any case.

## pdf.js

- Package: `pdfjs-dist` 6.5.438 – https://www.npmjs.com/package/pdfjs-dist/v/6.5.438
- Source: https://github.com/mozilla/pdf.js
- Licence: Apache-2.0

Reads the text layer of PDF documents and draws scanned pages. Runs on the page itself, without a Worker.
`pdf.worker.min.mjs` is still needed: it holds the PDF parser, which the page imports as an ordinary module.
`wasm/jbig2.wasm` (JBIG2 and fax images) and `wasm/openjpeg.wasm` (JPEG 2000) are loaded only for scanned PDFs with such images.

| File | Path in package | Bytes | SHA-256 |
|---|---|---:|---|
| `pdfjs/LICENSE` | `LICENSE` | 10174 | `0d542e0c8804e39aa7f37eb00da5a762149dc682d7829451287e11b938e94594` |
| `pdfjs/pdf.min.mjs` | `legacy/build/pdf.min.mjs` | 537769 | `522ad2c83bc8a0010e7f0cc60d0892b77c8d2bf2c9702dc12288311d94270f42` |
| `pdfjs/pdf.worker.min.mjs` | `legacy/build/pdf.worker.min.mjs` | 1327591 | `b4c8353ded0d88d2e2009574a29eb4e0c3ff7e942ecdf51ef5f71566a9667f31` |
| `pdfjs/wasm/jbig2.wasm` | `wasm/jbig2.wasm` | 103671 | `466f45c2a61a698152fb5400c27e56ff2ceb73dcb71fde3fc366a502308eaab0` |
| `pdfjs/wasm/openjpeg.wasm` | `wasm/openjpeg.wasm` | 220817 | `7ea4b2b04613370ad4e9c1162da750cc88b4b176eac0d0c164b3caff23fc0a46` |
| `pdfjs/wasm/LICENSE_JBIG2` | `wasm/LICENSE_JBIG2` | 12862 | `9e66b7f1b934a28b37f3bc4dac97915de1674271e79a0a88182a18ed9731b4d1` |
| `pdfjs/wasm/LICENSE_OPENJPEG` | `wasm/LICENSE_OPENJPEG` | 2112 | `a6af136f3e15038a666b61f376612a07d9a4e48cb7c01adbf3e33b3f14ab49b6` |
| `pdfjs/wasm/LICENSE_PDFJS_JBIG2` | `wasm/LICENSE_PDFJS_JBIG2` | 555 | `aad3cce09842e00e9e11ad5e8fef8cc02fbc3a3768fe2f007443b9cee37aaee5` |
| `pdfjs/wasm/LICENSE_PDFJS_OPENJPEG` | `wasm/LICENSE_PDFJS_OPENJPEG` | 1285 | `717fc62da03292dbb4dd0c8280bd4ce7bb8550dcf31d772bc93455fb50313425` |

## Tesseract.js

- Package: `tesseract.js` 7.0.0 – https://www.npmjs.com/package/tesseract.js/v/7.0.0
- Source: https://github.com/naptha/tesseract.js
- Licence: Apache-2.0

Text recognition in photos and scans: the page-side library and its worker script.

| File | Path in package | Bytes | SHA-256 |
|---|---|---:|---|
| `tesseract/LICENSE.md` | `LICENSE.md` | 11357 | `b40930bbcf80744c86c46a12bc9da056641d722716c378f5659b9e555ef833e1` |
| `tesseract/tesseract.esm.min.js` | `dist/tesseract.esm.min.js` | 63220 | `64871d76c75609fd5413b88a8171e2ef40deedd77d5875ba23df104b2d05eb29` |
| `tesseract/worker.min.js` | `dist/worker.min.js` | 111307 | `576b7df7e3393e137e51849357c9adb53fe7ac1bb69bfa06cf3d61520f182c6d` |
| `tesseract/worker.min.js.LICENSE.txt` | `dist/worker.min.js.LICENSE.txt` | 466 | `45f54171aeaa1d10c0c1a66f374b7bba1f02472b1487fbe892eec04f840002ac` |

## Tesseract engine (WebAssembly)

- Package: `tesseract.js-core` 7.0.0 – https://www.npmjs.com/package/tesseract.js-core/v/7.0.0
- Source: https://github.com/naptha/tesseract.js-core
- Licence: Apache-2.0

The recognition engine. The worker downloads one variant, depending on what the browser supports:
`relaxedsimd-lstm` with relaxed SIMD, otherwise `simd-lstm` with SIMD, otherwise `lstm`. All three can therefore be selected.

| File | Path in package | Bytes | SHA-256 |
|---|---|---:|---|
| `tesseract/core/LICENSE` | `LICENSE` | 11358 | `c6596eb7be8581c18be736c846fb9173b69eccf6ef94c5135893ec56bd92ba08` |
| `tesseract/core/tesseract-core-lstm.wasm.js` | `tesseract-core-lstm.wasm.js` | 3896484 | `eef5f8b2f8e20e150680b20adaec4a60babafee3adbe8a94583c81fee46e8680` |
| `tesseract/core/tesseract-core-simd-lstm.wasm.js` | `tesseract-core-simd-lstm.wasm.js` | 3899472 | `c58b46a4c796c0b8afccf77591d5b875b6896b45d402bbce8caa6f5362447b38` |
| `tesseract/core/tesseract-core-relaxedsimd-lstm.wasm.js` | `tesseract-core-relaxedsimd-lstm.wasm.js` | 3905767 | `861a536cf9ef8e63cb644d57bab39c388f37f7d6b6f60024b741c5f6b39a59b3` |

## Slovenian language model

- Package: `@tesseract.js-data/slv` 1.0.0 – https://www.npmjs.com/package/@tesseract.js-data/slv/v/1.0.0
- Source: https://github.com/naptha/tessdata
- Licence: MIT (package), Apache-2.0 (model)

Integer version of the model from https://github.com/tesseract-ocr/tessdata_best. The package has no licence file; `LICENSE` is the one of the tessdata_best repository.

| File | Path in package | Bytes | SHA-256 |
|---|---|---:|---|
| `tesseract/lang/slv.traineddata.gz` | `4.0.0_best_int/slv.traineddata.gz` | 1346857 | `23550808c5ae045a2c6cabcb8a03a52239ffeaf45571d1120135ddc632d021f1` |
| `tesseract/lang/LICENSE` | – | 10173 | `a6cba85bc92e0cff7a450b1d873c0eaa2e9fc96bf472df0247a26bec77bf3ff9` |
