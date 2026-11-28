# ✨ Glow Cards

## Disclaimer
> **AI-generated project:** The cards in this repository were generated using AI.

## Cards

Glow Cards currently includes seven card types:

| Card               | Type                                     | Description                                       |
| ------------------ | ---------------------------------------- | ------------------------------------------------- |
| 💡 Light           | `custom:reference-basic-light-card`      | Compact on/off light or switch card               |
| 🎚️ Dimmable Light | `custom:reference-brightness-light-card` | Light card with brightness slider                 |
| 👤 Person          | `custom:reference-person-picture-card`   | Person presence card with optional battery status |
| 📊 Sensor          | `custom:reference-sensor-state-card`     | Sensor value card with configurable active state  |
| 🌡️ Thermostat     | `custom:reference-thermostat-card`       | Climate card with target-temperature controls     |
| ➡️ Navigation      | `custom:reference-navigation-card`       | Dashboard navigation card                         |
| Vacuum             | `custom:reference-vacuum-card`            | Optional dock and consumable indicators           |

All cards can be configured through YAML and include a Home Assistant visual editor.

### Interaction actions

The light, dimmable-light, and sensor cards support Home Assistant-style
`tap_action`, `double_tap_action`, and `hold_action` overrides. Supported actions
include `toggle`, `more-info`, `navigate`, `url`, `assist`, `perform-action`, and
`none`.

### Vacuum water indicator

Configure one optional `water_entity` with either a binary sensor (`on` means
water needs attention) or a dock error sensor. The water indicator glows for
`water_empty` (refill the clean-water tank) and `waste_water_tank_full` (empty the
waste-water tank); other dock errors leave it inactive.

`card_color` sets the card's glow, background tint, main icon, reset icons,
and inactive indicators and borders. It defaults to the original green
(`[95, 212, 190]`) in all states.
`active_icon_color` sets the warning indicators and their borders, defaulting to
`[255, 145, 138]`.
Existing `active_color` values remain supported as a fallback for
`active_icon_color`.

~~~yaml
type: custom:reference-vacuum-card
entity: vacuum.robot
water_entity: sensor.robot_dock_error
~~~

Use `water_entity` in place of the previous `clean_water_entity` and
`dirty_water_entity` fields.

### Vacuum picture dropdown

Choose **Picture (shown when expanded)** in the vacuum card editor using Home
Assistant's media picker. The picture starts hidden; the arrow opens and closes
it. The card keeps the shared Glow border and interior lines.

The `image` field stores the media picker's selection. **Picture zoom** in the
editor sets the optional `image_zoom` multiplier. It defaults to `1`. Larger
values zoom from the center and crop the edges inside the picture frame.

~~~yaml
image:
  media_content_id: media-source://media_source/local/vacuum.jpg
  media_content_type: image/jpeg
image_zoom: 1.5
~~~

### Additional style for navbar card

Paste this into your Navbar Card configuration. It uses the same dark glass,
softly cut corners, and rounded octagonal buttons as Glow Cards. Profile images
fill the octagonal buttons. Submenu popups share the glass finish and active
highlights, including layouts with labels inside their buttons. Counter badges
stay circular and sit above the icon borders.

See the [Navbar Card styling reference](https://joseluis9595.github.io/lovelace-navbar-card/docs/configuration/styles/)
for the supported selectors.

~~~yaml
styles: |-
  :host {
    --glow-nav-active-rgb: 144, 191, 255;
    --glow-nav-badge-rgb: 255, 145, 138;
    --glow-nav-edge-rgb: 103, 192, 211;

    --glow-nav-shape: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cpath fill='white' d='M34.7 1H65.3Q70.3 1 73.84 4.54L95.46 26.16Q99 29.7 99 34.7V65.3Q99 70.3 95.46 73.84L73.84 95.46Q70.3 99 65.3 99H34.7Q29.7 99 26.16 95.46L4.54 73.84Q1 70.3 1 65.3V34.7Q1 29.7 4.54 26.16L26.16 4.54Q29.7 1 34.7 1Z'/%3E%3C/svg%3E");

    --glow-nav-outline: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cpath fill='none' stroke='white' stroke-width='2' d='M34.7 1H65.3Q70.3 1 73.84 4.54L95.46 26.16Q99 29.7 99 34.7V65.3Q99 70.3 95.46 73.84L73.84 95.46Q70.3 99 65.3 99H34.7Q29.7 99 26.16 95.46L4.54 73.84Q1 70.3 1 65.3V34.7Q1 29.7 4.54 26.16L26.16 4.54Q29.7 1 34.7 1Z'/%3E%3C/svg%3E");
  }

  /* Compact glass container */

  .navbar-card {
    --navbar-border-radius: 10px;
  }

  .navbar-card,
  .navbar-popup {
    border-radius: 10px !important;
    overflow: visible !important;

    border: 1px solid
      rgba(var(--glow-nav-edge-rgb), .55) !important;

    background:
      linear-gradient(
        156deg,
        rgba(235, 251, 255, .09),
        rgba(235, 251, 255, .025) 28%,
        transparent 29% 68%,
        rgba(211, 242, 255, .025) 69%,
        transparent 86%
      ),
      linear-gradient(
        125deg,
        rgba(27, 43, 52, .85),
        rgba(12, 24, 31, .9)
      ) !important;

    -webkit-backdrop-filter: blur(18px) saturate(135%);
    backdrop-filter: blur(18px) saturate(135%);

    box-shadow:
      inset 0 1px 0 rgba(235, 251, 255, .18),
      inset 0 -1px 0 rgba(0, 0, 0, .28),
      0 4px 12px rgba(0, 0, 0, .28) !important;
  }

  /* Keep badges and glows unclipped */

  .routes,
  .route,
  .route .button,
  .popup-item,
  .popup-item .button {
    overflow: visible !important;
  }

  /* Compact button geometry */

  .route .button,
  .popup-item .button {
    --button-edge: rgba(117, 191, 211, .38);
    --button-face: rgba(10, 19, 28, .35);
    --button-reflection: rgba(216, 246, 255, .14);

    position: relative;
    isolation: isolate;
    box-sizing: border-box;

    width: 48px !important;
    height: 48px !important;

    border: none !important;
    border-radius: 0 !important;
    background: transparent !important;
    box-shadow: none !important;
  }

  /* iOS-compatible octagonal surface */

  .route .button::before,
  .popup-item:not(.popuplabelbackground) .button::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    pointer-events: none;

    background:
      linear-gradient(
        155deg,
        var(--button-reflection),
        transparent 48%
      ),
      var(--button-face);

    -webkit-mask: var(--glow-nav-shape)
      center / 100% 100% no-repeat;

    mask: var(--glow-nav-shape)
      center / 100% 100% no-repeat;
  }

  /* Thin octagonal outline */

  .route .button::after,
  .popup-item:not(.popuplabelbackground) .button::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 2;
    pointer-events: none;

    background:
      linear-gradient(
        145deg,
        rgba(216, 246, 255, .5),
        var(--button-edge) 35%,
        var(--button-edge)
      );

    -webkit-mask: var(--glow-nav-outline)
      center / 100% 100% no-repeat;

    mask: var(--glow-nav-outline)
      center / 100% 100% no-repeat;
  }

  /* Icons */

  .route .icon,
  .popup-item .icon {
    color: #9dbfce !important;
    filter: drop-shadow(0 1px 1px rgba(0, 0, 0, .3));
  }

  /* Active buttons */

  .route .button.active,
  .route.active .button,
  .popup-item.active .button,
  .popup-item .button.active {
    --button-edge: rgba(var(--glow-nav-active-rgb), .95);
    --button-face: rgba(var(--glow-nav-active-rgb), .1);
    --button-reflection: rgba(231, 251, 255, .12);

    filter:
      drop-shadow(0 0 3px rgba(var(--glow-nav-active-rgb), .35))
      drop-shadow(0 0 6px rgba(var(--glow-nav-active-rgb), .12));
  }

  .route .button.active .icon,
  .route.active .icon,
  .popup-item.active .icon,
  .popup-item .button.active .icon {
    color: rgb(var(--glow-nav-active-rgb)) !important;

    filter:
      drop-shadow(0 1px 1px rgba(0, 0, 0, .3))
      drop-shadow(0 0 4px rgba(var(--glow-nav-active-rgb), .5));
  }

  /* Full-size octagonal images */

  .route .button:has(.image),
  .popup-item:not(.popuplabelbackground) .button:has(.image) {
    padding: 0 !important;
  }

  .route .image,
  .popup-item:not(.popuplabelbackground) .image {
    position: absolute;
    inset: 0;
    z-index: 1;

    width: 100% !important;
    height: 100% !important;
    max-width: none !important;
    max-height: none !important;

    margin: 0 !important;
    padding: 0 !important;

    display: block;
    object-fit: cover;
    object-position: center;
    border-radius: 0 !important;

    -webkit-mask: var(--glow-nav-shape)
      center / 100% 100% no-repeat;

    mask: var(--glow-nav-shape)
      center / 100% 100% no-repeat;
  }

  /* Popup glass */

  .navbar-popup {
    padding: 12px !important;
    gap: 10px;
  }

  .navbar-popup-backdrop {
    background: rgba(3, 8, 14, .48) !important;
    -webkit-backdrop-filter: blur(3px);
    backdrop-filter: blur(3px);
  }

  .popup-item .label {
    color: #c4c8d0 !important;
    font-size: 13px;
    font-weight: 600;
    text-shadow: 0 1px 2px rgba(0, 0, 0, .4);
  }

  .popup-item.active .label {
    color: rgb(var(--glow-nav-active-rgb)) !important;
  }

  /* Popup buttons with integrated labels */

  .popup-item.popuplabelbackground .button {
    width: auto !important;
    min-width: 48px;
    padding: 0 12px !important;
    gap: 8px;
    border-radius: 10px !important;

    border: 1px solid var(--button-edge) !important;

    background:
      linear-gradient(
        155deg,
        var(--button-reflection),
        transparent 48%
      ),
      var(--button-face) !important;
  }

  .popup-item.popuplabelbackground .image {
    width: 32px !important;
    height: 32px !important;
    flex-shrink: 0;
    object-fit: cover;
    object-position: center;
    border-radius: 0 !important;

    -webkit-mask: var(--glow-nav-shape)
      center / 100% 100% no-repeat;

    mask: var(--glow-nav-shape)
      center / 100% 100% no-repeat;
  }

  /* Circular notification badges */

  .badge,
  .badge.with-counter {
    position: absolute;
    z-index: 3 !important;

    top: -4px !important;
    right: -6px !important;

    width: 20px !important;
    min-width: 20px !important;
    max-width: 20px !important;
    height: 20px !important;

    padding: 0 !important;
    box-sizing: border-box !important;

    display: flex !important;
    align-items: center !important;
    justify-content: center !important;

    border-radius: 50% !important;

    font-size: 11px !important;
    font-weight: 700 !important;
    line-height: 1 !important;

    color: rgb(var(--glow-nav-badge-rgb)) !important;

    background:
      linear-gradient(145deg, #181e27, #070b11) !important;

    border: 1px solid
      rgba(var(--glow-nav-badge-rgb), .58) !important;

    box-shadow:
      inset 0 1px 1px rgba(255, 255, 255, .09),
      0 0 5px rgba(var(--glow-nav-badge-rgb), .38),
      0 4px 9px rgba(0, 0, 0, .36) !important;
  }

  .badge.with-counter {
    letter-spacing: -.3px !important;
  }
~~~

---

## Installation

### HACS

1. Open **HACS** in Home Assistant.
2. Add this repository as a **Custom Repository**.
3. Select **Dashboard / Lovelace** as the repository type.
4. Install **Glow Cards**.
5. Refresh your browser.

If the cards do not appear immediately, reload Home Assistant and clear the browser cache.
