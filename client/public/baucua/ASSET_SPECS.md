# Bầu Cua Stage PNG Assets Specification

## Required Files

Place PNG files in this folder (`/public/baucua/`):

### Minimum (3 files):
1. **stage_shadow.png** - Large soft ambient shadow under entire stage
2. **dish.png** - The golden dish/plate (antique gold ceramic)
3. **lid.png** - The red bowl lid (crimson ceramic with golden knob)

### Recommended (5 files):
4. **contact_shadow.png** - Sharp shadow where lid touches dish
5. **lid_shadow.png** - Shadow cast by lid (for animation)

---

## Asset Specifications

### Canvas Size
- **Recommended**: 1024px × 768px or 1280px × 960px
- All files MUST have the same canvas size
- All files MUST share the same center point

### Transparency
- All files MUST have transparent background (PNG-24 with alpha)
- No white/colored backgrounds

### Lighting
- Single light source: **top-left** (approximately 10 o'clock)
- Consistent across all assets

### Style Requirements

#### stage_shadow.png
- Soft, blurred elliptical shadow
- Opacity: ~40-50%
- Position: Centered horizontally, slightly below dish center
- Size: Wider than dish (approximately 110-120% width)

#### dish.png
- Antique gold ceramic color palette
- Visible rim with thickness (5-8px visual)
- Inner shadow showing depth
- Glossy highlight on rim (top-left)
- Subtle reflection/specular
- NO shadow in this file

#### lid.png
- Crimson/red ceramic color palette
- Dome shape with visible rim thickness
- Golden knob on top (amber gradient)
- Specular highlight (top-left white reflection)
- Decorative gold ring detail (optional)
- NO shadow in this file

#### contact_shadow.png (recommended)
- Sharp-edged elliptical shadow
- Darker than stage_shadow
- Size: Same as lid base diameter
- Used for: Fading out when lid lifts

#### lid_shadow.png (recommended)
- Medium-blur shadow for lid
- Will be scaled/faded during animation
- Alternative: Use 2 PNGs (lid_shadow_0.png, lid_shadow_1.png) for crossfade

---

## Export Settings

### Photoshop/Illustrator
- Format: PNG-24
- Transparency: ON
- Interlaced: OFF (smaller file)
- Resolution: 72 DPI (web)

### Figma
- Export as PNG
- Include "id" suffix: OFF
- Background: Transparent

### Blender (3D render)
- Film > Transparent: ON
- Output format: PNG RGBA
- Color depth: 8 bit

---

## Testing Checklist

After placing assets:
1. [ ] All files same dimensions
2. [ ] All files have transparent background
3. [ ] Dish and lid visually align when stacked
4. [ ] Lighting direction consistent (top-left)
5. [ ] No visible seams or artifacts
6. [ ] Files load correctly in browser (check DevTools Network)

---

## Placeholder Mode

Until real assets are provided, the component will use CSS-rendered fallback.
Set `USE_PNG_ASSETS = true` in BowlAndDice.tsx when ready.
