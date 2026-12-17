# Super Trunfo LDI — Prompts de Arte (O Grande Cassino do Kronos)

> Quando ler: antes de gerar qualquer fundo de salão ou peça de UI do Super Trunfo.
> Base: `SUPER_TRUNFO_TEMAS.md` §2 (mapa Saguão + 10 salões) e §5 (kit de arte); `SUPER_TRUNFO_CASSINO_PLANO.md` §4 (visual) e §6 (arte nova).
> Atualizado: 2026-12-10 · Status: pronto para gerador de imagem.

## Como usar

- Todo prompt é **em inglês**, autossuficiente e já inclui o estilo LDI.
- **Fundo opaco** = preenche o quadro inteiro, sem canal alfa. **Transparente** = fundo com alfa 0 (exportar `.webp` com transparência, bordas limpas, sem sombra de contato).
- **Nada de texto na arte.** Nenhum prompt pede letras, números, letreiros legíveis ou wordmark — a tipografia (fonte display art-déco) é composta depois no motor do jogo.
- **Bloco de estilo (já embutido em cada prompt):** anime cel-shaded, festa de gala art-déco com neon e brilho de cassino, mármore negro + ouro gasto, neon ciano e magenta, lâmpadas âmbar, tema LDI, sem texto.
- Respeitar zona segura: nos fundos, manter centro e bordas com áreas relativamente limpas para sobrepor cartas, painéis e botões.

### Negative prompt global (usar em todos)

```text
neg text, letters, alphabet, numbers, digits, typography, signage words, captions,
watermark, signature, logo lettering, blurry, low-res, jpeg artifacts, flat lighting,
muddy colors, deformed, photographic, plain 3D render, empty default UI boxes
```

---

## Parte A — Fundos dos Salões (opacos)

Saguão + 10 salões, cada um em **1080 × 1920 (vertical)** e **1920 × 1080 (horizontal)**.

### Saguão das Ilusões

**A1. Saguão das Ilusões — vertical**
- Arquivo: `bg_saguao_ilusoes_1080x1920.webp`
- Tamanho: 1080 × 1920 px (9:16)
- Transparência: Opaco

```text
Grand entrance hall of a floating art-déco casino gala, vertical composition. Black mirrored
marble floor reflecting neon, a wine-red carpet running down the central axis to a glowing
holographic statue of an elegant shadowy man surrounded by cyan light, an illuminated fountain
of floating golden casino chips beside it, an ornate chip-dispenser shop counter and a giant
golden fortune wheel to one side, worn-gold stepped-deco columns and capitals, brass elevator
doors and a service staircase at the edges, cyan and magenta neon accent frames, chandeliers,
drifting glitter and faint haze. Menacing-luxury "Lutas de Ilusão" underworld vibe, safe empty
floor areas for UI overlay. Anime cel-shaded, art-déco gala casino, black marble and worn gold,
cyan and magenta neon, warm amber bulbs, glossy cinematic lighting, ultra-detailed, opaque
full-bleed background, no text, no letters, no numbers, no signage, no watermark.
```

**A2. Saguão das Ilusões — horizontal**
- Arquivo: `bg_saguao_ilusoes_1920x1080.webp`
- Tamanho: 1920 × 1080 px (16:9)
- Transparência: Opaco

```text
Grand entrance hall of a floating art-déco casino gala, wide horizontal establishing shot.
Black mirrored marble floor reflecting neon, symmetric composition with a glowing holographic
statue of an elegant shadowy man in the center crowned by cyan light, an illuminated fountain
of floating golden chips at its base, an ornate chip-dispenser shop counter and a giant golden
fortune wheel on the right, worn-gold stepped-deco columns, brass elevator doors far center and
a service staircase on the left, cyan and magenta neon frames, chandeliers, glitter haze.
Menacing-luxury "Lutas de Ilusão" vibe, clean side and top areas for UI. Anime cel-shaded,
art-déco gala casino, black marble and worn gold, cyan and magenta neon, warm amber bulbs,
glossy cinematic lighting, ultra-detailed, opaque full-bleed background, no text, no letters,
no numbers, no signage, no watermark.
```

### 1. Beco do Corre (Térreo — Ala Rua)

**A3. Beco do Corre — vertical**
- Arquivo: `bg_s01_beco_do_corre_1080x1920.webp`
- Tamanho: 1080 × 1920 px (9:16)
- Transparência: Opaco

```text
Rain-slick brick alley in a Brazilian city turned into a gritty street-level casino nook,
vertical composition. Wet reflective bricks, an improvised neon sign made of abstract glowing
tube shapes (decorative, no lettering), stacked wooden crates, a vintage "Warrior" style
bicycle leaning on the wall, puddles mirroring cyan and magenta neon, distant traffic glow and
steam vents, chain-link and dripping pipes, a battered card table set up in the background.
Lo-fi street mood fused with art-déco gala lights, empty areas for UI. Anime cel-shaded,
art-déco gala casino, grimy street glamour, cyan and magenta neon, warm amber lamps, glossy
cinematic lighting, ultra-detailed, opaque full-bleed background, no text, no letters, no
numbers, no signage, no watermark.
```

**A4. Beco do Corre — horizontal**
- Arquivo: `bg_s01_beco_do_corre_1920x1080.webp`
- Tamanho: 1920 × 1080 px (16:9)
- Transparência: Opaco

```text
Rain-slick brick alley downtown at night, wide horizontal shot, gritty street casino ambience.
Wet reflective bricks stretching sideways, an abstract neon tube sign glowing (decorative only,
no words), wooden crates and a vintage "Warrior" bicycle against the wall, glowing puddles with
cyan and magenta reflections, distant traffic and steam, chain-link fence, a makeshift card
table to one side. Lo-fi street energy with art-déco gala neon, clean top band for UI. Anime
cel-shaded, art-déco gala casino, grimy street glamour, cyan and magenta neon, warm amber
lamps, glossy cinematic lighting, ultra-detailed, opaque full-bleed background, no text, no
letters, no numbers, no signage, no watermark.
```

### 2. Anexo Abandonado (Térreo — Porta Lateral)

**A5. Anexo Abandonado — vertical**
- Arquivo: `bg_s02_anexo_abandonado_1080x1920.webp`
- Tamanho: 1080 × 1920 px (9:16)
- Transparência: Opaco

```text
Abandoned concrete hideout with abstract graffiti murals (no words), vertical composition.
Painted concrete walls lit by amber neon, an improvised card table built on the hood of an old
car, cheap cups on it, exposed pipes and hanging cables, warm amber and faint magenta glow, a
cozy-but-grim refuge feel with punk alt-rock energy, scattered clutter and old posters with
blank abstract designs. Fused with art-déco casino warmth. Anime cel-shaded, art-déco gala
casino, concrete and worn gold accents, amber and magenta neon, glossy cinematic lighting,
ultra-detailed, opaque full-bleed background, no text, no letters, no numbers, no signage, no
watermark.
```

**A6. Anexo Abandonado — horizontal**
- Arquivo: `bg_s02_anexo_abandonado_1920x1080.webp`
- Tamanho: 1920 × 1080 px (16:9)
- Transparência: Opaco

```text
Abandoned concrete hideout, wide horizontal shot, spray-painted walls with abstract murals (no
words), amber neon wash, a card table improvised over an old car hood with cheap cups, exposed
pipes and cables, warm amber and hint of magenta, underground refuge mood with punk alt-rock
edge, scattered junk and blank abstract posters. Art-déco casino warmth blended in, clean areas
for UI. Anime cel-shaded, art-déco gala casino, concrete and worn gold accents, amber and
magenta neon, glossy cinematic lighting, ultra-detailed, opaque full-bleed background, no text,
no letters, no numbers, no signage, no watermark.
```

### 3. Boate Risca a Faca (Subsolo — Escada de Serviço)

**A7. Boate Risca a Faca — vertical**
- Arquivo: `bg_s03_boate_risca_a_faca_1080x1920.webp`
- Tamanho: 1080 × 1920 px (9:16)
- Transparência: Opaco

```text
Degraded underground nightclub, vertical composition. Red and purple strobe light cutting
through dense smoke, scratched dark wood, metal grating and caged lighting, a low stage/DJ
corner glowing, neon tubes as abstract shapes (no lettering), sweat-glossed walls, bass-pulse
energy, menacing club-casino mood. Art-déco gala details peeking through the grime. Anime
cel-shaded, art-déco gala casino, red and purple neon, black lacquer, warm amber accents,
glossy cinematic lighting, ultra-detailed, opaque full-bleed background, no text, no letters,
no numbers, no signage, no watermark.
```

**A8. Boate Risca a Faca — horizontal**
- Arquivo: `bg_s03_boate_risca_a_faca_1920x1080.webp`
- Tamanho: 1920 × 1080 px (16:9)
- Transparência: Opaco

```text
Degraded underground nightclub, wide horizontal shot. Red and purple strobe beams through thick
smoke, scratched wood floor and walls, metal grating, caged red lighting, a stage/DJ glow at one
end, abstract neon tube shapes (no words), gritty bass-driven club-casino atmosphere with
art-déco trim hints. Anime cel-shaded, art-déco gala casino, red and purple neon, black lacquer,
warm amber accents, glossy cinematic lighting, ultra-detailed, opaque full-bleed background, no
text, no letters, no numbers, no signage, no watermark.
```

### 4. Sala das Equações (1º Andar — Elevador)

**A9. Sala das Equações — vertical**
- Arquivo: `bg_s04_sala_equacoes_1080x1920.webp`
- Tamanho: 1080 × 1920 px (9:16)
- Transparência: Opaco

```text
Grand art-déco classroom, vertical composition. A giant dark green chalkboard filling the back
wall with floating holographic blue chalk-like formula glyphs (abstract, non-readable,
decorative only, absolutely no letters or digits), mahogany desks with thin gold fillets, warm
amber sconces plus electric blue hologram glow, a dry jazz and ticking-clock mood, geometric
deco ceiling. Elegant scholarly casino lounge. Anime cel-shaded, art-déco gala casino, mahogany
and worn gold, electric blue and cyan glow, glossy cinematic lighting, ultra-detailed, opaque
full-bleed background, no text, no letters, no numbers, no signage, no watermark.
```

**A10. Sala das Equações — horizontal**
- Arquivo: `bg_s04_sala_equacoes_1920x1080.webp`
- Tamanho: 1920 × 1080 px (16:9)
- Transparência: Opaco

```text
Grand art-déco classroom, wide horizontal shot. A monumental dark chalkboard spanning the back
with floating holographic blue chalk-like abstract formula shapes (non-readable, no letters or
digits, decorative only), rows of mahogany desks with gold fillets, amber sconces and electric
blue hologram light, geometric deco ceiling, dry jazz lecture-hall mood. Anime cel-shaded,
art-déco gala casino, mahogany and worn gold, electric blue and cyan glow, glossy cinematic
lighting, ultra-detailed, opaque full-bleed background, no text, no letters, no numbers, no
signage, no watermark.
```

### 5. Palco Superconcerto (2º Andar — Elevador)

**A11. Palco Superconcerto — vertical**
- Arquivo: `bg_s05_palco_superconcerto_1080x1920.webp`
- Tamanho: 1080 × 1920 px (9:16)
- Transparência: Opaco

```text
Monumental concert stage inside an art-déco casino theater, vertical composition. Magenta and
gold spotlights sweeping down, towering speaker stacks, luminous confetti drifting in the air,
a glossy synthwave guitar on a stand, cheering crowd silhouettes low in frame, ornate golden
proscenium with deco fans, haze and sparks. Euphoric show-energy casino gala. Anime cel-shaded,
art-déco gala casino, magenta and gold neon, warm amber bulbs, glossy cinematic lighting,
ultra-detailed, opaque full-bleed background, no text, no letters, no numbers, no signage, no
watermark.
```

**A12. Palco Superconcerto — horizontal**
- Arquivo: `bg_s05_palco_superconcerto_1920x1080.webp`
- Tamanho: 1920 × 1080 px (16:9)
- Transparência: Opaco

```text
Monumental concert stage, wide horizontal shot inside an art-déco casino theater. Magenta and
gold spotlights crossing the stage, towering speaker stacks flanking, glowing confetti in the
air, a synthwave guitar center on a stand, crowd silhouettes at the bottom edge, ornate golden
proscenium with deco fan motifs, haze and sparks. Glamorous show-casino energy, wide top area
for UI. Anime cel-shaded, art-déco gala casino, magenta and gold neon, warm amber bulbs, glossy
cinematic lighting, ultra-detailed, opaque full-bleed background, no text, no letters, no
numbers, no signage, no watermark.
```

### 6. Pavilhão de Azuma (3º Andar — Ponte de Vidro)

**A13. Pavilhão de Azuma — vertical**
- Arquivo: `bg_s06_pavilhao_azuma_1080x1920.webp`
- Tamanho: 1080 × 1920 px (9:16)
- Transparência: Opaco

```text
Japanese pavilion fused with art-déco casino luxury, vertical composition. Shoji room dividers
lit by cyan neon, a glass floor revealing a mirror-like water pool beneath with koi-like light
shapes, hanging red lanterns, subtle rain streaks on the windows, koto-meets-electronic mood,
polished dark wood and gold trim. Serene but opulent. Anime cel-shaded, art-déco gala casino,
cyan neon and red lantern glow, worn gold and dark wood, glossy cinematic lighting,
ultra-detailed, opaque full-bleed background, no text, no letters, no numbers, no signage, no
watermark.
```

**A14. Pavilhão de Azuma — horizontal**
- Arquivo: `bg_s06_pavilhao_azuma_1920x1080.webp`
- Tamanho: 1920 × 1080 px (16:9)
- Transparência: Opaco

```text
Japanese pavilion blended with art-déco casino grandeur, wide horizontal shot. Illuminated shoji
panels in cyan neon, a glass floor over a reflective water pool with glowing light shapes, red
lanterns hanging in a row, subtle rain on glass, koto-electronic ambience, dark polished wood and
gold trim, balanced symmetric layout. Anime cel-shaded, art-déco gala casino, cyan neon and red
lantern glow, worn gold and dark wood, glossy cinematic lighting, ultra-detailed, opaque
full-bleed background, no text, no letters, no numbers, no signage, no watermark.
```

### 7. Camarote VIP Yohualticit (4º Andar — Elevador Dourado)

**A15. Camarote VIP Yohualticit — vertical**
- Arquivo: `bg_s07_camarote_yohualticit_1080x1920.webp`
- Tamanho: 1080 × 1920 px (9:16)
- Transparência: Opaco

```text
Ultra-luxury VIP sky lounge on the 90th floor of a crystal-and-steel tower, vertical
composition. Panoramic floor-to-ceiling glass overlooking a futuristic glittering city at night,
polished chrome and white-gold surfaces, electric blue neon lines, curved art-déco furniture,
a sleek VIP card table, soft electronic lounge glow and reflections. Refined corporate-futurist
casino glamour. Anime cel-shaded, art-déco gala casino, chrome, white gold and electric blue
neon, glossy cinematic lighting, ultra-detailed, opaque full-bleed background, no text, no
letters, no numbers, no signage, no watermark.
```

**A16. Camarote VIP Yohualticit — horizontal**
- Arquivo: `bg_s07_camarote_yohualticit_1920x1080.webp`
- Tamanho: 1920 × 1080 px (16:9)
- Transparência: Opaco

```text
Ultra-luxury VIP sky lounge, wide horizontal shot, 90th floor crystal-and-steel tower. Sweeping
panoramic glass with a futuristic city glowing at night, polished chrome and white-gold, electric
blue neon strips, curved deco furniture and a sleek VIP card table, mirrored floor reflections,
luxurious electronic lounge mood. Anime cel-shaded, art-déco gala casino, chrome, white gold and
electric blue neon, glossy cinematic lighting, ultra-detailed, opaque full-bleed background, no
text, no letters, no numbers, no signage, no watermark.
```

### 8. Templo Xakaxi 1450 (Subsolo Profundo — Porta Secreta)

**A17. Templo Xakaxi 1450 — vertical**
- Arquivo: `bg_s08_templo_xakaxi_1450_1080x1920.webp`
- Tamanho: 1080 × 1920 px (9:16)
- Transparência: Opaco

```text
Deep underground futurist temple ruins of an ancestral Xakaxi tribe, vertical composition.
Carved stone walls braided with carbon-fiber veins, monumental pillars, pulsing green and gold
runes made of abstract glowing shapes (decorative, no readable glyphs), precious stone inlays,
tribal drum-meets-electronic mood, floating dust and embers, warm gold and emerald glow.
Sacred high-stakes casino temple. Anime cel-shaded, art-déco gala casino fused with ancient
tribal-tech, emerald and gold neon, stone and worn gold, glossy cinematic lighting,
ultra-detailed, opaque full-bleed background, no text, no letters, no numbers, no signage, no
watermark.
```

**A18. Templo Xakaxi 1450 — horizontal**
- Arquivo: `bg_s08_templo_xakaxi_1450_1920x1080.webp`
- Tamanho: 1920 × 1080 px (16:9)
- Transparência: Opaco

```text
Deep underground futurist temple of the Xakaxi tribe, wide horizontal shot. Carved stone walls
with carbon-fiber inlays, towering pillars along the hall, pulsing green and gold abstract runes
(non-readable, decorative), gemstone studs, floating dust and embers, tribal-electronic grandeur,
symmetric layout. Anime cel-shaded, art-déco gala casino fused with ancient tribal-tech, emerald
and gold neon, stone and worn gold, glossy cinematic lighting, ultra-detailed, opaque full-bleed
background, no text, no letters, no numbers, no signage, no watermark.
```

### 9. Fenda do Servidor / Multiverso Webshard (Porta Glitch)

**A19. Fenda do Servidor — vertical**
- Arquivo: `bg_s09_fenda_servidor_1080x1920.webp`
- Tamanho: 1080 × 1920 px (9:16)
- Transparência: Opaco

```text
Digital multiverse anomaly tearing through a casino's server room, vertical composition. Broken
floating geometry, electric blue smoke, white-blue crystal shards drifting, glitched abstract
neon signboards (shapes only, no letters), fragments hinting at other comic worlds, distorted
perspective, synth-glitch energy, a fractured card table at the center. Chaotic yet glamorous.
Anime cel-shaded, art-déco gala casino metaverse, electric blue and cyan neon with magenta
glitch accents, glossy cinematic lighting, ultra-detailed, opaque full-bleed background, no
text, no letters, no numbers, no signage, no watermark.
```

**A20. Fenda do Servidor — horizontal**
- Arquivo: `bg_s09_fenda_servidor_1920x1080.webp`
- Tamanho: 1920 × 1080 px (16:9)
- Transparência: Opaco

```text
Digital multiverse breach inside a casino server hall, wide horizontal shot. Floating shattered
geometry, electric blue smoke, white-blue crystal shards suspended, glitched abstract neon panels
(no letters), fragments of other worlds bleeding through, warped perspective, synth-glitch mood,
a fractured card table center. Anime cel-shaded, art-déco gala casino metaverse, electric blue
and cyan neon with magenta glitch accents, glossy cinematic lighting, ultra-detailed, opaque
full-bleed background, no text, no letters, no numbers, no signage, no watermark.
```

### 10. Cobertura de Obsidiana (Topo — Elevador Privado)

**A21. Cobertura de Obsidiana — vertical**
- Arquivo: `bg_s10_cobertura_obsidiana_1080x1920.webp`
- Tamanho: 1080 × 1920 px (9:16)
- Transparência: Opaco

```text
Sinister luxury penthouse under a glass dome during a Pacific storm, vertical composition. Black
marble floor and walls, contained black flames burning inside columns of golden Nexium metal,
an obsidian throne and card table at the center, lightning flashing outside the storm-tossed sea,
dark gold and crimson accents, a faint corrupt purple-black glow, ominous orchestra mood.
Supreme-boss casino throne room. Anime cel-shaded, art-déco gala casino, black marble, gold and
crimson, dark purple-black glow, glossy cinematic lighting, ultra-detailed, opaque full-bleed
background, no text, no letters, no numbers, no signage, no watermark.
```

**A22. Cobertura de Obsidiana — horizontal**
- Arquivo: `bg_s10_cobertura_obsidiana_1920x1080.webp`
- Tamanho: 1920 × 1080 px (16:9)
- Transparência: Opaco

```text
Sinister luxury penthouse, wide horizontal shot, beneath a glass dome during a Pacific storm.
Black mirrored marble, black flames contained in golden Nexium columns along the sides, an
obsidian throne and card table centered, lightning over the stormy sea beyond the glass, dark
gold and crimson accents with a corrupt purple-black glow, orchestral dread. Anime cel-shaded,
art-déco gala casino, black marble, gold and crimson, dark glow, glossy cinematic lighting,
ultra-detailed, opaque full-bleed background, no text, no letters, no numbers, no signage, no
watermark.
```

---

## Parte B — Peças de UI (transparentes, alfa 0)

Todas com fundo **transparente de verdade (alfa 0)**, exportadas em `.webp` com canal alfa. Exportar com bordas limpas, sem sombra de contato, sem moldura de fundo.

### B1. Logo / Emblema (só símbolo, sem letras)

- Arquivo: `ui_logo_emblema.webp`
- Tamanho: 1536 × 1536 px (1:1)
- Transparência: **Transparente (alfa 0)**

```text
Symbol-only game logo emblem for a Super Trunfo casino, no lettering at all. A central art-déco
sunburst medallion holding a stylized trophy flanked by two crossed playing cards, a glossy
casino chip and a subtle crowned eye / crown motif, crescent and mask undertones (illusion
theme), indigenous-deco fusion linework, gold metal with cyan and magenta neon rim light, glossy
highlights, crisp edges. Isolated on a fully transparent background (true alpha), centered,
front view. Anime cel-shaded, art-déco gala casino emblem, gold plus cyan and magenta neon,
glossy, ultra-detailed, no text, no letters, no numbers, no watermark, no signature.
```

### B2. Botões (kit de placas vazias)

- Arquivo: `ui_botoes_kit.webp`
- Tamanho: 1536 × 512 px
- Transparência: **Transparente (alfa 0)**

```text
A horizontal kit of three empty art-déco casino button plates arranged in a row, evenly spaced:
one large primary wide button, one secondary wide button, one small round icon button. Gold-trim
glossy plates with a clean, completely empty inner area for text overlay, cyan neon edge for the
primary, magenta neon edge for the secondary, amber for the icon button, subtle bevels and fan
ornaments. Blank plates, no text at all. Isolated on a fully transparent background (true alpha),
crisp cut edges, no drop shadow. Anime cel-shaded, art-déco gala casino UI, gold with cyan and
magenta neon, glossy, ultra-detailed, no text, no letters, no numbers, no watermark.
```

### B3. Painel / Moldura de conteúdo (9-slice)

- Arquivo: `ui_painel.webp`
- Tamanho: 1536 × 1024 px
- Transparência: **Transparente (alfa 0)**

```text
Ornate art-déco framed panel, front view, friendly to 9-slice scaling. Thick gold fan-corner
frame with stepped geometric trim, black glossy lacquer border, a completely empty dark interior
reserved for content, cyan and magenta neon accent lines tracing the frame, small gem studs.
Frame itself isolated on a fully transparent background (true alpha) around the outer edges,
crisp cut edges, no drop shadow. Anime cel-shaded, art-déco gala casino UI, gold plus cyan and
magenta neon, glossy, ultra-detailed, no text, no letters, no numbers, no watermark.
```

### B4. Moldura de carta

- Arquivo: `ui_moldura_carta.webp`
- Tamanho: 1024 × 1434 px (retrato, ~0.71)
- Transparência: **Transparente (alfa 0)**

```text
A single ornate collectible trading-card frame, vertical portrait orientation. Elaborate gold
art-déco border with stepped corners and filigree, gemstone studs, subtle cyan and magenta neon
accents, glossy metal highlights, and a completely hollow transparent center window where the
character artwork will be placed. Only the frame is rendered, isolated on a fully transparent
background (true alpha), crisp cut edges, no drop shadow, no background fill. Anime cel-shaded,
art-déco gala casino card UI, gold with cyan and magenta neon, glossy, ultra-detailed, no text,
no letters, no numbers, no watermark.
```

### B5. Fichas de cassino (5 valores, denominados por emblema, sem números)

Cada ficha: cerâmica grossa com borda serrilhada, face art-déco brilhante, emblema em relevo, aro de neon. **Sem números nem texto** — o valor é dado só pelo emblema + cor.

**B5.1 Ficha 25 — Caveira Nexus**
- Arquivo: `ui_ficha_25_caveira.webp`
- Tamanho: 512 × 512 px (1:1)
- Transparência: **Transparente (alfa 0)**

```text
A single premium casino chip seen at a slight three-quarter top angle. Thick ceramic body with a
ridged edge, glossy art-déco patterned face in deep black and electric cyan, an embossed stylized
skull emblem in the center (Nexus phantom motif), cyan neon rim light, gold micro-trim. No
numbers, no text. Isolated on a fully transparent background (true alpha), no drop shadow.
Anime cel-shaded, art-déco gala casino chip, black and cyan neon with gold, glossy, ultra-
detailed, no text, no letters, no numbers, no watermark.
```

**B5.2 Ficha 50 — Raio Thunderbolt**
- Arquivo: `ui_ficha_50_raio.webp`
- Tamanho: 512 × 512 px (1:1)
- Transparência: **Transparente (alfa 0)**

```text
A single premium casino chip at a slight three-quarter top angle. Thick ceramic body, ridged
edge, glossy art-déco face in electric yellow-gold with black accents, an embossed stylized
lightning-bolt emblem glowing in the center (Thunderbolt motif), warm neon rim light, gold trim.
No numbers, no text. Isolated on a fully transparent background (true alpha), no drop shadow.
Anime cel-shaded, art-déco gala casino chip, electric yellow and gold with black, glossy,
ultra-detailed, no text, no letters, no numbers, no watermark.
```

**B5.3 Ficha 100 — Katana**
- Arquivo: `ui_ficha_100_katana.webp`
- Tamanho: 512 × 512 px (1:1)
- Transparência: **Transparente (alfa 0)**

```text
A single premium casino chip at a slight three-quarter top angle. Thick ceramic body, ridged
edge, glossy art-déco face in magenta and brushed silver, an embossed elegant katana emblem
(crescent-blade, Nina motif) in the center, magenta neon rim light, polished gold trim. No
numbers, no text. Isolated on a fully transparent background (true alpha), no drop shadow. Anime
cel-shaded, art-déco gala casino chip, magenta and silver with gold, glossy, ultra-detailed, no
text, no letters, no numbers, no watermark.
```

**B5.4 Ficha 250 — Machado**
- Arquivo: `ui_ficha_250_machado.webp`
- Tamanho: 512 × 512 px (1:1)
- Transparência: **Transparente (alfa 0)**

```text
A single premium casino chip at a slight three-quarter top angle. Thick ceramic body, ridged
edge, glossy art-déco face in ember orange, red and black, an embossed stylized double-axe emblem
(Xakixi/Kim motif) in the center, hot orange neon rim light, gold trim. No numbers, no text.
Isolated on a fully transparent background (true alpha), no drop shadow. Anime cel-shaded,
art-déco gala casino chip, ember orange and black with gold, glossy, ultra-detailed, no text, no
letters, no numbers, no watermark.
```

**B5.5 Ficha 500 — Coroa de Kronos**
- Arquivo: `ui_ficha_500_coroa.webp`
- Tamanho: 512 × 512 px (1:1)
- Transparência: **Transparente (alfa 0)**

```text
A single ultra-premium casino chip at a slight three-quarter top angle. Thick ceramic body,
ridged edge, glossy art-déco face in royal black and rich gold with a faint dark-purple corrupt
glow, an embossed regal crown emblem in the center (Kronos motif), gold neon rim light, jewel
studs. No numbers, no text. Isolated on a fully transparent background (true alpha), no drop
shadow. Anime cel-shaded, art-déco gala casino chip, black and royal gold with dark purple glow,
glossy, ultra-detailed, no text, no letters, no numbers, no watermark.
```

### B6. Slot machine (peças separadas, todas transparentes)

Montagem em partes para animação em código: gabinete + alavanca + barra de lâmpadas + vidro da janela.

**B6.1 Gabinete (corpo da máquina)**
- Arquivo: `ui_slot_gabinete.webp`
- Tamanho: 1024 × 1536 px (2:3, retrato)
- Transparência: **Transparente (alfa 0)**

```text
A tall art-déco casino slot machine cabinet, front view, body only. Black lacquer body with
chunky worn-gold stepped trim, an empty twin-reel window (blank, no digits rendered), an empty
top marquee panel ready for insert, a side mount for a lever, decorative deco fans and gem studs,
glowing cyan and magenta neon edge accents. Completely empty windows and panels, no text.
Isolated on a fully transparent background (true alpha), crisp cut edges, no drop shadow. Anime
cel-shaded, art-déco gala casino slot cabinet, black lacquer and gold, cyan and magenta neon,
glossy, ultra-detailed, no text, no letters, no numbers, no watermark.
```

**B6.2 Alavanca (separada)**
- Arquivo: `ui_slot_alavanca.webp`
- Tamanho: 512 × 1024 px (1:2, vertical)
- Transparência: **Transparente (alfa 0)**

```text
A standalone slot machine lever, vertical. Polished chrome-and-gold arm with an art-déco base
mount and a glossy red ball grip at the top, small gem accent, subtle cyan neon reflection along
the shaft, mechanical hinge detail. Isolated on a fully transparent background (true alpha),
crisp cut edges, no drop shadow. Anime cel-shaded, art-déco gala casino hardware, chrome, gold
and red, glossy, ultra-detailed, no text, no letters, no numbers, no watermark.
```

**B6.3 Barra de lâmpadas (marquee aceso)**
- Arquivo: `ui_slot_lampadas.webp`
- Tamanho: 1024 × 256 px (4:1, faixa horizontal)
- Transparência: **Transparente (alfa 0)**

```text
A horizontal marquee light bar of round warm bulbs in a gold bezel, front view. A row of evenly
spaced glowing amber bulbs with soft bloom, some alternating dim for a running-light animation
feel, gold art-déco frame with fan details at the ends. Isolated on a fully transparent
background (true alpha), crisp cut edges, no drop shadow, no background plate. Anime cel-shaded,
art-déco gala casino lights, warm amber glow on gold, glossy, ultra-detailed, no text, no
letters, no numbers, no watermark.
```

**B6.4 Vidro da janela (rolo)**
- Arquivo: `ui_slot_vidro.webp`
- Tamanho: 512 × 512 px (1:1)
- Transparência: **Transparente (alfa 0)**

```text
A curved glass pane for a slot-machine reel window, isolated transparent asset. Subtle cyan tint,
soft diagonal reflections and edge gloss, tiny highlight streaks, slightly rounded corners,
hollow see-through center so the reels show behind it. No digits, no text. Isolated on a fully
transparent background (true alpha), crisp cut edges, no drop shadow, no frame fill. Anime
cel-shaded, art-déco gala casino glass, cyan tint with warm highlights, glossy, ultra-detailed,
no text, no letters, no numbers, no watermark.
```

---

## Inventário (resumo)

| Arquivo | Tamanho | Transparência |
|---|---|---|
| `bg_saguao_ilusoes_1080x1920.webp` | 1080 × 1920 | Opaco |
| `bg_saguao_ilusoes_1920x1080.webp` | 1920 × 1080 | Opaco |
| `bg_s01_beco_do_corre_1080x1920.webp` | 1080 × 1920 | Opaco |
| `bg_s01_beco_do_corre_1920x1080.webp` | 1920 × 1080 | Opaco |
| `bg_s02_anexo_abandonado_1080x1920.webp` | 1080 × 1920 | Opaco |
| `bg_s02_anexo_abandonado_1920x1080.webp` | 1920 × 1080 | Opaco |
| `bg_s03_boate_risca_a_faca_1080x1920.webp` | 1080 × 1920 | Opaco |
| `bg_s03_boate_risca_a_faca_1920x1080.webp` | 1920 × 1080 | Opaco |
| `bg_s04_sala_equacoes_1080x1920.webp` | 1080 × 1920 | Opaco |
| `bg_s04_sala_equacoes_1920x1080.webp` | 1920 × 1080 | Opaco |
| `bg_s05_palco_superconcerto_1080x1920.webp` | 1080 × 1920 | Opaco |
| `bg_s05_palco_superconcerto_1920x1080.webp` | 1920 × 1080 | Opaco |
| `bg_s06_pavilhao_azuma_1080x1920.webp` | 1080 × 1920 | Opaco |
| `bg_s06_pavilhao_azuma_1920x1080.webp` | 1920 × 1080 | Opaco |
| `bg_s07_camarote_yohualticit_1080x1920.webp` | 1080 × 1920 | Opaco |
| `bg_s07_camarote_yohualticit_1920x1080.webp` | 1920 × 1080 | Opaco |
| `bg_s08_templo_xakaxi_1450_1080x1920.webp` | 1080 × 1920 | Opaco |
| `bg_s08_templo_xakaxi_1450_1920x1080.webp` | 1920 × 1080 | Opaco |
| `bg_s09_fenda_servidor_1080x1920.webp` | 1080 × 1920 | Opaco |
| `bg_s09_fenda_servidor_1920x1080.webp` | 1920 × 1080 | Opaco |
| `bg_s10_cobertura_obsidiana_1080x1920.webp` | 1080 × 1920 | Opaco |
| `bg_s10_cobertura_obsidiana_1920x1080.webp` | 1920 × 1080 | Opaco |
| `ui_logo_emblema.webp` | 1536 × 1536 | Transparente |
| `ui_botoes_kit.webp` | 1536 × 512 | Transparente |
| `ui_painel.webp` | 1536 × 1024 | Transparente |
| `ui_moldura_carta.webp` | 1024 × 1434 | Transparente |
| `ui_ficha_25_caveira.webp` | 512 × 512 | Transparente |
| `ui_ficha_50_raio.webp` | 512 × 512 | Transparente |
| `ui_ficha_100_katana.webp` | 512 × 512 | Transparente |
| `ui_ficha_250_machado.webp` | 512 × 512 | Transparente |
| `ui_ficha_500_coroa.webp` | 512 × 512 | Transparente |
| `ui_slot_gabinete.webp` | 1024 × 1536 | Transparente |
| `ui_slot_alavanca.webp` | 512 × 1024 | Transparente |
| `ui_slot_lampadas.webp` | 1024 × 256 | Transparente |
| `ui_slot_vidro.webp` | 512 × 512 | Transparente |
