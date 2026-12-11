// Textos do Álbum/Rolês/Férias. O catálogo (tama.album.*, tama.roles.*, tama.ferias.*, tama.retorno.*, tama.cat.*,
// tama.meses.*) vem da Unity pelo dicionário do Tama; aqui ficam só os textos que o web reescreve (toque/mouse/teclado).
import { useCallback } from 'react'
import { useLanguage } from '../../../../context/LanguageContext'
import { textoDe } from './tamaEmpregosI18n'

const WEB = {
  pt: {
    fechar: 'Fechar', anterior: 'Anterior', proxima: 'Próxima', entendi: 'Entendi', pular: 'Pular', confirmar: 'Confirmar',
    cancelar: 'Cancelar', voltoJa: 'Volto já', abrirAlbum: 'Abrir álbum', pagina: 'Página {n} de {total}', ir: 'Ir',
    tutAlbumCorpo: 'Cada rolê e cada férias que o bichinho faz rende uma figurinha. São 6 por mês, em 12 páginas, mais uma página de Passeios. Toque numa figurinha para ver grande; deslize para trocar de página. Página completa dá prêmio e adesivo.',
    tutSaidasTitulo: 'Rolês e Férias',
    tutSaidasCorpo: 'Pague com Dinheiro de Trabalho e o bichinho sai de verdade: rolês duram minutos, férias 24 horas reais, mesmo com o jogo fechado. Ele volta com uma figurinha nova.',
    semFigurinhas: 'Nada aqui ainda.', petAtual: 'Bichinho', tempoFora: 'Volta em {tempo}',
  },
  en: {
    fechar: 'Close', anterior: 'Previous', proxima: 'Next', entendi: 'Got it', pular: 'Skip', confirmar: 'Confirm',
    cancelar: 'Cancel', voltoJa: 'Back soon', abrirAlbum: 'Open album', pagina: 'Page {n} of {total}', ir: 'Go',
    tutAlbumCorpo: 'Every outing and every vacation your pet takes earns a sticker. 6 per month, 12 pages, plus a Walks page. Tap a sticker to see it big; swipe to change page. A full page gives a prize and a sticker.',
    tutSaidasTitulo: 'Outings and Vacations',
    tutSaidasCorpo: 'Pay with Work Money and your pet really leaves: outings last minutes, vacations 24 real hours, even with the game closed. It comes back with a new sticker.',
    semFigurinhas: 'Nothing here yet.', petAtual: 'Pet', tempoFora: 'Back in {tempo}',
  },
  es: {
    fechar: 'Cerrar', anterior: 'Anterior', proxima: 'Siguiente', entendi: 'Entendido', pular: 'Omitir', confirmar: 'Confirmar',
    cancelar: 'Cancelar', voltoJa: 'Vuelvo ya', abrirAlbum: 'Abrir álbum', pagina: 'Página {n} de {total}', ir: 'Ir',
    tutAlbumCorpo: 'Cada salida y cada vacación de tu mascota da un cromo. Son 6 al mes, en 12 páginas, más una página de Paseos. Toca un cromo para verlo grande; desliza para cambiar de página. Página completa da premio y pegatina.',
    tutSaidasTitulo: 'Salidas y Vacaciones',
    tutSaidasCorpo: 'Paga con Dinero de Trabajo y la mascota sale de verdad: las salidas duran minutos, las vacaciones 24 horas reales, incluso con el juego cerrado. Vuelve con un cromo nuevo.',
    semFigurinhas: 'Nada aquí todavía.', petAtual: 'Mascota', tempoFora: 'Vuelve en {tempo}',
  },
  ja: {
    fechar: '閉じる', anterior: '前へ', proxima: '次へ', entendi: 'わかった', pular: 'スキップ', confirmar: '決定', cancelar: 'やめる',
    voltoJa: 'すぐ戻るよ', abrirAlbum: 'アルバムを開く', pagina: '{n}/{total}ページ', ir: '行く',
    tutAlbumCorpo: 'おでかけやバカンスのたびにシールがもらえます。1か月6枚、12ページとおさんぽページ。タップで大きく表示、スワイプでページ切り替え。',
    tutSaidasTitulo: 'おでかけとバカンス', tutSaidasCorpo: 'おしごとマネーを払うと、ペットが本当に出かけます。おでかけは数分、バカンスは実時間で24時間。新しいシールを持って帰ってきます。',
    semFigurinhas: 'まだありません。', petAtual: 'ペット', tempoFora: '{tempo}後に帰宅',
  },
  ko: {
    fechar: '닫기', anterior: '이전', proxima: '다음', entendi: '알겠어요', pular: '건너뛰기', confirmar: '확인', cancelar: '취소',
    voltoJa: '곧 돌아와요', abrirAlbum: '앨범 열기', pagina: '{n}/{total} 페이지', ir: '가기',
    tutAlbumCorpo: '외출과 휴가를 다녀올 때마다 스티커를 받아요. 한 달에 6장, 12페이지와 산책 페이지가 있어요. 탭하면 크게 보고, 밀어서 페이지를 넘겨요.',
    tutSaidasTitulo: '외출과 휴가', tutSaidasCorpo: '일 돈으로 결제하면 펫이 실제로 떠나요. 외출은 몇 분, 휴가는 실제 24시간이에요. 새 스티커를 들고 돌아와요.',
    semFigurinhas: '아직 없어요.', petAtual: '펫', tempoFora: '{tempo} 후 복귀',
  },
  'zh-Hans': {
    fechar: '关闭', anterior: '上一页', proxima: '下一页', entendi: '知道了', pular: '跳过', confirmar: '确认', cancelar: '取消',
    voltoJa: '马上回来', abrirAlbum: '打开相册', pagina: '第{n}/{total}页', ir: '前往',
    tutAlbumCorpo: '每次外出和度假都能获得一张贴纸。每月6张，共12页，另有散步页。点按查看大图，滑动翻页。集齐一页有奖励和贴纸。',
    tutSaidasTitulo: '外出与度假', tutSaidasCorpo: '用工作金支付，宠物会真的出门：外出几分钟，度假真实24小时，关掉游戏也照常计时。回来时带着新贴纸。',
    semFigurinhas: '这里还没有。', petAtual: '宠物', tempoFora: '{tempo}后回来',
  },
  'zh-Hant': {
    fechar: '關閉', anterior: '上一頁', proxima: '下一頁', entendi: '知道了', pular: '跳過', confirmar: '確認', cancelar: '取消',
    voltoJa: '馬上回來', abrirAlbum: '開啟相簿', pagina: '第{n}/{total}頁', ir: '前往',
    tutAlbumCorpo: '每次外出和度假都能獲得一張貼紙。每月6張，共12頁，另有散步頁。點按檢視大圖，滑動翻頁。集滿一頁有獎勵和貼紙。',
    tutSaidasTitulo: '外出與度假', tutSaidasCorpo: '用工作金支付，寵物會真的出門：外出幾分鐘，度假真實24小時，關掉遊戲也照常計時。回來時帶著新貼紙。',
    semFigurinhas: '這裡還沒有。', petAtual: '寵物', tempoFora: '{tempo}後回來',
  },
}

/** t = dicionário do Tama (Unity); tw = textos web. */
export function useAlbumI18n() {
  const { locale, t } = useLanguage()
  const tw = useCallback((k, v) => textoDe(WEB, locale, k, v), [locale])
  return { t, tw, locale }
}

/** 90061000 ms -> "25 h 01 min" | "12 min 05 s" */
export function formatarTempo(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60
  if (h > 0) return `${h} h ${String(m).padStart(2, '0')} min`
  return `${m} min ${String(r).padStart(2, '0')} s`
}
