# Strip artwork fonts

Self-hosted WOFF2 artwork faces; CSS aliases start with `Warkah Strip` and do not replace interface Jost/Cormorant families.

Caveat, DM Mono, Jost, Cormorant Garamond and Libre Barcode 39 were extracted from the supplied `Warkah Kenang Photo Strips.html` reference, with binary WOFF2 signature verification. Aliases/subset declarations are in `src/styles/strip-fonts.css`. Cormorant's licence is `../cormorantgaramond-OFL.txt`; the other licences are beside these fonts.

UnifrakturCook was referenced but absent from that bundle. The actual referenced face was obtained from https://fonts.gstatic.com/s/unifrakturcook/v25/IurA6Yli8YOdcoky-0PTTdkm56n05Xwy1oP1sPh7.woff2 on 15 November 2026. Its SIL OFL and the other new font licences were obtained from the corresponding official https://github.com/google/fonts/tree/main/ofl family directories.

Only the eight required WOFF2 binaries and licence texts ship. This source README is excluded by the existing public-asset cleanup. Native-script names use system native-script fallback fonts rather than these Latin decorative faces.
