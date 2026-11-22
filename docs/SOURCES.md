# Source register — 22 November 2026

See [CENSUS_IMPORT.md](CENSUS_IMPORT.md) for the additional 175 selectable resort/discovery links and 124 pending locality records.

## Active in-page demo sources

### YouTube

The [official embedding documentation](https://support.google.com/youtube/answer/171780?hl=en) describes the provider and youtube-nocookie.com privacy-enhanced mode. Uploaders can disable embedding. The demo preserves provider controls and channel attribution.

The official oEmbed endpoint returned **HTTP 200**, matching titles, authors and iframe snippets for all three IDs:

| Location | Video ID | Channel |
| --- | --- | --- |
| Sassolungo | 7NwoSzJZofg | Villa al Bosco |
| Saalbach Hinterglemm | 7gikDXbCmVo | WebCam NL |
| La Plagne, Bergerie | 8aT69PVOFWY | TRINUM SnapMyRide |

Example verification endpoint: https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=7NwoSzJZofg&format=json.

This confirms a published provider, not uninterrupted streaming, fresh images, geographic availability or a separate commercial content licence. No video extraction, thumbnail copying or re-streaming is performed.

### Foto-Webcam.eu

The [provider terms](https://www.foto-webcam.eu/webcam/infos/) explicitly permit the official iframe provider. They require readable, clickable credit linking to the camera page and prohibit cropping or distorting images. We preserve the provider and display the clickable www.foto-webcam.eu credit outside the frame.

- [Ritten / Renon, Berggasthof Plörr](https://www.foto-webcam.eu/webcam/ritten/): individual camera entry checked on the provider information page.
- [Rudolfshütte / Weißsee](https://www.foto-webcam.eu/webcam/rudolfshuette/): individual camera entry checked on the same page.
- [Zell am See](https://www.foto-webcam.eu/webcam/zellamsee/): camera used in the provider iframe example.

Official provider format: https://www.foto-webcam.eu/webcam/ID/?frame=1, from the snippet on webcam/iframe/?wc=ID. The latter is an instruction page, not the provider. These cameras show periodic photographs and archive/animation features, not necessarily continuous live video. Their status remains unverified.

Initial final check: all six endpoints returned HTTP 200. Actual images were visible for Sassolungo and Ritten / Renon. Sassolungo showed an older timestamp: available content, not a certified live broadcast. Ritten / Renon showed images dated 22 November 2026. Neither observation feeds a persistent green status.

## Sources evaluated but not activated

- [World Ski Cams](https://www.worldskicams.com/en/terms): published terms permit embedding, including commercial use, with attribution. However, its site and embed endpoint returned **HTTP 402, DEPLOYMENT_DISABLED** during direct checks. It is excluded from the active catalog. The aggregator statement does not independently verify upstream rights.
- [feratel](https://www.feratel.com/en/feratel-online-partners): offers a free partnership program requiring contact and activation. No request was sent and no agreement is claimed for this project.

## Privacy and limitations

Fresh visits start with empty panels. Selecting a camera reveals only local artwork and details. Every external provider needs a separate explicit activation. No external frame, thumbnail, font, tracker or preconnect loads before that activation. Activation is not saved; only layout and camera choices are stored locally.

Loading a provider still transmits IP and technical browser data, including with YouTube privacy-enhanced mode. Removing an iframe stops activity from the embedded page but cannot undo transmitted data or delete external cookies. Provider content may use its own language; the English SnowCamDash interface does not alter external providers.

The project does not certify upstream rights or guarantee availability or freshness. Before monetising, review current terms, individual sources, hosting rules and advertising/consent requirements. This demo adds no advertising or analytics.
