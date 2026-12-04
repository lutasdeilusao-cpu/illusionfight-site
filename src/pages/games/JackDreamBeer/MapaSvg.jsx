import { arteJack } from './arte'
import { localDisponivel } from './engine'
import { CIDADES } from './world'

const CENA = {
  marelia: {
    ceu: '#19253d', longe: '#283950', perto: '#314456', agua: '#25384c', luz: '#edb76f',
    linha: 'M0 218H27V190H48V161H78V191H101V117H136V145H161V192H189V133H225V161H243V105H278V156H308V190H331V143H358V167H390V194H411V122H437V154H465V178H482V154H512V360H0Z',
  },
  auranis: {
    ceu: '#202d42', longe: '#2b4157', perto: '#34536a', agua: '#243e54', luz: '#7bd5cb',
    linha: 'M0 227H27V145H67V218H103V164H158V221H183V109H192V153H223V220H246V175H289V218H318V133H327V171H355V220H378V153H425V215H468V171H512V360H0Z',
  },
  karnazar: {
    ceu: '#242a43', longe: '#39445d', perto: '#476078', agua: '#345065', luz: '#c0d9f0',
    linha: 'M0 214L44 161 81 169 132 119 150 143 188 89 222 143 250 124 282 177 314 149 350 192 392 124 421 145 456 116 512 183V360H0Z',
  },
}

export default function MapaSvg({ estado, noite, nomeLocal, t, selecionar }) {
  const cidade = CIDADES[estado.cidade]
  const arte = CENA[estado.cidade]
  const imagem = arteJack(`${estado.cidade}-${noite ? 'noite' : 'dia'}`) ?? arteJack(`${estado.cidade}-dia`)
  const sprite = imagem && arteJack('jack-idle')
  const pontoJack = cidade.pontos[cidade.locais.indexOf(estado.local)]
  const trajeto = cidade.pontos.map(([x, y]) => `${x},${y}`).join(' ')
  return (
    <svg className="jdb-preview-svg" data-raster={!!imagem} viewBox="0 0 512 344" aria-label={`${t(estado.cidade)} · ${t(noite ? 'noite' : 'dia')}`}>
      {imagem ? (
        <image href={imagem} width="512" height="344" preserveAspectRatio="none" />
      ) : (
        <>
          <rect width="512" height="344" fill={noite ? '#111827' : arte.ceu} />
          <circle cx="414" cy="64" r="28" fill={noite ? '#d4ddf0' : arte.luz} opacity=".62" />
          <path d="M0 180L46 132 106 176 169 115 222 161 273 98 330 169 392 130 452 174 512 112V344H0Z" fill={arte.longe} />
          <path d={arte.linha} fill={arte.perto} />
          <path d="M0 238L98 228 177 250 256 224 337 248 435 230 512 248V344H0Z" fill={arte.agua} />
          <path d="M0 307L131 287H242L342 300H512M31 329H174M361 320H458M344 270H476" fill="none" stroke={arte.luz} opacity=".23" strokeWidth="3" />
          {[108, 132, 193, 254, 275, 339, 418, 440].map((x, i) => (
            <rect key={x} x={x} y={174 + (i % 3) * 12} width="7" height="13" rx="1" fill={arte.luz} opacity={noite ? '.78' : '.34'} />
          ))}
          <polyline points={trajeto} fill="none" stroke="#0d121d" strokeWidth="20" strokeLinejoin="round" />
          <polyline points={trajeto} fill="none" stroke={arte.luz} strokeWidth="2" strokeDasharray="6 9" opacity=".64" />
        </>
      )}
      {cidade.locais.map((id, index) => {
        const [x, y] = cidade.pontos[index]
        const bloqueado = !localDisponivel(estado, id)
        const ativo = estado.local === id
        const iluminar = id === 'boteco' && noite
        return (
          <g key={id} className="jdb-preview-marcador" transform={`translate(${x} ${y})`}
            onClick={bloqueado ? undefined : () => selecionar(id)} data-bloqueado={bloqueado}
            aria-hidden="true">
            <circle r="28" fill="transparent" />
            <circle r={imagem ? 15 : 24} fill={iluminar ? '#b7783d' : '#161b2a'}
              stroke={ativo || iluminar ? '#ffe0a0' : '#8393ab'}
              strokeWidth={ativo ? 3 : 2} opacity={bloqueado ? '.72' : '.94'} />
            <path d="M-9 6V-5L0-12 9-5V6H3V-1H-3V6Z" fill={ativo ? '#ffe0a0' : '#d2d9e6'} />
            {ativo && <path d="M-7-29H7L0-20Z" fill="#ffe0a0" />}
            <text y={imagem ? 34 : 45} textAnchor="middle">{nomeLocal(id)}</text>
          </g>
        )
      })}
      {sprite && pontoJack && (
        <image className="jdb-preview-sprite" href={sprite}
          x={pontoJack[0] + 17} y={pontoJack[1] - 34} width="24" height="44" aria-hidden="true" />
      )}
      <path d="M17 17H42M17 17V37M495 17H470M495 17V37M17 327H42M17 327V307M495 327H470M495 327V307" stroke={arte.luz} opacity=".55" />
    </svg>
  )
}
