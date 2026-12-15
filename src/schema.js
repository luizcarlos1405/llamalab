// The content model. One JSON file per content type in data/.
//
// Collections are arrays of items; every item has a unique, URL-safe `id`
// (slug) that never changes after it's published. Singletons are one object.
// The admin builds its forms from these definitions, and the build and the
// admin both validate against them.
//
// Field types:
//   text, textarea, markdown, date (YYYY-MM-DD), time (HH:MM), url, email,
//   boolean, image, strings (array of short texts), group (object with
//   `fields`), repeater (array of objects with `fields`, at most `max`).
// Text and url fields can also require a `pattern` (a RegExp), explained to the
// editor by `patternMessage`.
//
// Three more types, for the albums (Fotos): `photos` (a list of { src, thumb, w, h }: the
// photo and its small copy, both repository-style paths of images in the bucket), `event` (an
// agenda event's id) and `hidden` (a text the form doesn't show; the album's cover, which the
// photos field picks).
//
// And `areas`, an artist's or an interview's: a text with several, separated by commas
// ("Música, Produção cultural"), at most `max` of them, each at most `maxLength` letters. The
// admin shows them as chips to mark (src/admin/fields.js).
//
// A boolean with `max` (the interviews' Destaque) is on in at most that many items of its
// collection: turning it on in one more turns it off in the oldest of the others, and the
// admin's form says so first (src/admin/app.js). With `upcoming` (the events' Destaque), only
// the events still to happen count, and the form doesn't take it from any: it asks the editor
// to pick which one leaves, since some of them are paid.
//
// `choice` (a news item's region) is one of `options`, [key, name] pairs, or none: the key, or
// ''. The admin shows them as chips, one at a time. A text field with `region` (an event's
// city) says under it which of the city filter's places it goes in (src/places.js).
//
// A field's `offPage` is for the admin's live preview, where the field in focus lights up its
// places on the page (src/admin/spotlight.js): when it has none there, the note says where it
// shows instead. On a group, it covers the group's fields.
//
// Image fields hold null or { src, alt, w, h, credit?, focus? }, where `src` is
// a repository path such as "images/agenda/noite-do-rock.webp", w/h are the
// stored pixel size and `focus` is a CSS object-position such as "50% 30%".
// Markdown fields use the subset in src/markdown.js and may embed images as
// ![texto alternativo](images/noticias/foo.webp "legenda"). The admin edits them visually
// (src/admin/richtext.js); `short: true` leaves out subtitles and images (an event's description).

import { SPOTIFY_PLAYLIST, commaList } from './util.js';
import { PHOTOS, NAV, LIGHTS } from './config.js';
import { MS_CITIES, REGIONS } from './places.js';

const EVENT_TYPES = ['Show', 'Festa', 'Festival', 'Teatro', 'Sarau', 'Exposição', 'Feira', 'Oficina', 'Cinema', 'Dança', 'Circo', 'Literatura', 'Encontro'];
const NEWS_KICKERS = ['Cena', 'Editais', 'Festivais', 'Formação', 'Música', 'Teatro', 'Artes visuais', 'Literatura', 'Cinema', 'Políticas culturais'];
const AREAS = ['Música', 'Teatro', 'Artes visuais', 'Artes cênicas', 'Circo', 'Cinema', 'Dança', 'Literatura', 'Rap', 'Produção cultural', 'Fotografia'];
// An artist's or an interview's areas, up to 3 (02/12/2026), in the text field they always had:
// on the site each is a tag and a filter. The admin's chips are the areas in use, by the
// artists and the interviews together; AREAS, the starting list, are the box's suggestions.
const AREA_FIELD = {
  key: 'area', label: 'Áreas', type: 'areas', suggestions: AREAS, max: 3, maxLength: 24,
  hint: 'Toque para marcar ou desmarcar, até 3. Uma área nova entra pela caixa. Quando ninguém mais estiver numa área, ela sai da lista sozinha.',
};

export const COLLECTIONS = {
  agenda: {
    name: 'agenda',
    file: 'data/agenda.json',
    label: 'Agenda',
    singular: 'evento',
    newLabel: 'Novo evento',
    route: 'agenda',
    imageDir: 'images/agenda',
    titleKey: 'title',
    idFrom: (item) => [item.title, item.date].filter(Boolean).join(' '),
    // Upcoming first in the admin is handled by the views; the file is kept
    // sorted by date so diffs stay small and predictable.
    sort: (a, b) => cmp(a.date, b.date) || cmp(a.time, b.time) || cmp(a.title, b.title),
    fields: [
      { key: 'title', label: 'Nome do evento', type: 'text', required: true, maxLength: 90, placeholder: 'Noite do Rock Autoral' },
      { key: 'category', label: 'Tipo', type: 'text', suggestions: EVENT_TYPES, maxLength: 24, placeholder: 'Show, teatro, feira…' },
      { key: 'date', label: 'Data', type: 'date', required: true, group: 'Quando' },
      { key: 'time', label: 'Horário', type: 'time', group: 'Quando' },
      { key: 'endTime', label: 'Até', type: 'time', group: 'Quando', hint: 'Opcional: a hora em que acaba. Pode passar da meia-noite.' },
      { key: 'endDate', label: 'Termina em', type: 'date', group: 'Quando', hint: 'Só para eventos de mais de um dia, como festivais e exposições.' },
      { key: 'venue', label: 'Local', type: 'text', maxLength: 60, placeholder: 'Galpão 7', group: 'Onde' },
      { key: 'address', label: 'Endereço', type: 'text', maxLength: 120, placeholder: 'Rua, número, bairro', group: 'Onde' },
      // its place in the agenda's city filter comes from it (regionOf(), src/places.js)
      { key: 'city', label: 'Cidade', type: 'text', default: 'Dourados', maxLength: 40, group: 'Onde', suggestions: MS_CITIES, region: true },
      { key: 'price', label: 'Entrada', type: 'text', maxLength: 30, placeholder: 'Grátis, R$ 20…' },
      { key: 'lineup', label: 'Atrações', type: 'text', maxLength: 140, hint: 'Separe com vírgulas. Aparece no cartaz.', placeholder: 'Ferrugem Elétrica, Os Tereré' },
      {
        key: 'summary', label: 'Chamada', type: 'textarea', maxLength: 120, hint: 'Uma ou duas frases sobre o rolê. Vai no post da agenda para o Instagram e nas prévias de link.', placeholder: 'Uma noite de rock autoral com três bandas da cidade',
        offPage: 'aparece na lista da agenda, nas prévias de link e no post do Instagram. Nesta página, só quando o evento não tem descrição.',
      },
      { key: 'description', label: 'Descrição', type: 'markdown', short: true },
      { key: 'image', label: 'Flyer', type: 'image', slot: 'flyer', hint: 'O flyer aparece inteiro, sem corte.' },
      { key: 'link', label: 'Link de ingressos ou informações', type: 'url', placeholder: 'https://…' },
      { key: 'linkLabel', label: 'Texto do botão do link', type: 'text', maxLength: 30, placeholder: 'Comprar ingresso', offPage: 'o botão só aparece quando tem um link.' },
      // the Agenda page's strip, up to 5 at the same time (03/12/2026); paid ones say so
      {
        key: 'featured', label: 'Destaque', type: 'boolean', max: 5, upcoming: true,
        hint: 'Até 5 eventos ao mesmo tempo, na faixa “Destaques do mês”, no topo da Agenda, o mais próximo primeiro. Quando o evento passa, ele sai da faixa e libera a vaga. O mais próximo também vira o “Próximo rolê” no topo da capa.',
        offPage: 'põe o evento na faixa dos destaques, no topo da Agenda, e o mais próximo vira o “Próximo rolê” da capa.',
      },
      {
        key: 'sponsored', label: 'Patrocinado', type: 'boolean',
        hint: 'Marque quando o destaque foi pago, em dinheiro ou em troca (ingressos, permuta). O evento ganha a etiqueta “Patrocinado” na faixa, no “Próximo rolê” da capa e na página dele. Destaque sem pagamento, como o de um evento beneficente, fica sem.',
        offPage: 'ligado, o evento ganha a etiqueta “Patrocinado” aqui, na faixa dos destaques e no “Próximo rolê” da capa.',
      },
    ],
  },

  noticias: {
    name: 'noticias',
    file: 'data/noticias.json',
    label: 'Radar Cultural',
    singular: 'notícia do Radar',
    newLabel: 'Nova notícia do Radar',
    searchLabel: 'Buscar notícias…', // "Buscar radar cultural…" otherwise
    route: 'radar-cultural', // the pages' address; the admin's routes and the files keep the name
    imageDir: 'images/noticias',
    titleKey: 'title',
    idFrom: (item) => item.title,
    sort: (a, b) => cmp(b.date, a.date) || cmp(a.title, b.title),
    fields: [
      { key: 'title', label: 'Título', type: 'text', required: true, maxLength: 120 },
      { key: 'kicker', label: 'Editoria', type: 'text', suggestions: NEWS_KICKERS, maxLength: 24, placeholder: 'Cena, Editais…' },
      // the Radar page's city filter (03/12/2026)
      {
        key: 'region', label: 'Região', type: 'choice', options: REGIONS,
        hint: 'Em qual filtro do Radar a notícia aparece. Toque de novo para tirar: sem região, ela aparece só em “Tudo”, como uma notícia do estado todo.',
        offPage: 'põe a notícia num filtro da página do Radar Cultural. Os filtros aparecem quando as notícias estão em pelo menos duas regiões.',
      },
      { key: 'date', label: 'Data', type: 'date', required: true, default: 'today' },
      { key: 'summary', label: 'Resumo', type: 'textarea', maxLength: 300, hint: 'Uma ou duas frases. Aparece na capa e nas prévias de link.', offPage: 'aparece na capa e nas prévias de link. Nesta página, só quando é diferente do começo do texto.' },
      { key: 'image', label: 'Foto', type: 'image', slot: 'noticia' },
      { key: 'body', label: 'Texto', type: 'markdown', required: true },
      { key: 'author', label: 'Autoria', type: 'text', maxLength: 60 },
      { key: 'featured', label: 'Manchete da capa', type: 'boolean', hint: 'A notícia destacada mais recente abre o Radar Cultural na capa.', offPage: 'a notícia marcada mais recente abre o Radar Cultural na capa.' },
    ],
  },

  entrevistas: {
    name: 'entrevistas',
    file: 'data/entrevistas.json',
    label: 'Backstage',
    singular: 'entrevista',
    newLabel: 'Nova entrevista',
    searchLabel: 'Buscar entrevistas…', // the list's search box; the others say "Buscar <label>…"
    about: 'Matérias em que a gente conversa com a pessoa (artista, músico, produtor cultural…) e conta a história dela com mais fôlego: fotos da trajetória e o ponto de vista dela, num jeito mais jornalístico. Um perfil curto vai no Catálogo cultural.',
    route: 'backstage', // the pages' address; the admin's routes and the files keep the name
    imageDir: 'images/entrevistas',
    titleKey: 'title',
    idFrom: (item) => item.title || item.name,
    sort: (a, b) => cmp(b.date, a.date) || cmp(a.title, b.title),
    fields: [
      { key: 'title', label: 'Título', type: 'text', required: true, maxLength: 120, placeholder: 'Raique Moura, o menino que nunca parou de inventar mundos' },
      { key: 'name', label: 'Quem', type: 'text', required: true, maxLength: 60, hint: 'Pessoa, banda ou coletivo.' },
      { key: 'role', label: 'O que faz', type: 'text', maxLength: 160, placeholder: 'Cantora e compositora' },
      AREA_FIELD,
      // the pages show no date (the Radar keeps its own), but it orders and numbers the interviews
      {
        key: 'date', label: 'Data', type: 'date', required: true, default: 'today',
        hint: 'Não aparece no site, mas define a ordem em que as entrevistas aparecem: a mais nova vem primeiro. Também dá o número de cada uma (Nº 01 é a mais antiga).',
        offPage: 'não aparece no site, mas define a ordem em que as entrevistas aparecem: a mais nova vem primeiro.',
      },
      { key: 'photo', label: 'Retrato', type: 'image', slot: 'retrato' },
      { key: 'quote', label: 'Frase em destaque', type: 'textarea', maxLength: 160, hint: 'Aparece grande, entre aspas.' },
      { key: 'highlight', label: 'Palavra marcada na frase', type: 'text', maxLength: 30, hint: 'Opcional. Uma palavra da frase, pintada de vermelho.', offPage: 'só aparece quando é uma palavra da frase em destaque.' },
      { key: 'summary', label: 'Resumo', type: 'textarea', maxLength: 300, hint: 'Aparece nas listas e nas prévias de link.', offPage: 'aparece nas listas e nas prévias de link. Nesta página, só quando é diferente do começo do texto.' },
      { key: 'body', label: 'Texto', type: 'markdown' },
      {
        key: 'qa', label: 'Perguntas e respostas', type: 'repeater', itemLabel: 'Pergunta',
        fields: [
          { key: 'q', label: 'Pergunta', type: 'textarea', required: true },
          { key: 'a', label: 'Resposta', type: 'textarea', required: true },
        ],
      },
      { key: 'video', label: 'Vídeo (YouTube)', type: 'url', placeholder: 'https://youtu.be/…' },
      {
        key: 'links', label: 'Links', type: 'repeater', itemLabel: 'Link',
        fields: [
          { key: 'label', label: 'Texto', type: 'text', required: true, maxLength: 40, placeholder: 'Instagram' },
          { key: 'url', label: 'Endereço', type: 'url', required: true },
        ],
      },
      { key: 'author', label: 'Autoria', type: 'text', maxLength: 60 },
      // up to 3 open the Backstage page, one under the other (02/12/2026); the newest also opens
      // the home page's strip
      {
        key: 'featured', label: 'Destaque', type: 'boolean', max: 3,
        hint: 'Até 3 marcadas abrem a página Backstage, a mais nova primeiro. A mais nova também abre o Backstage na capa.',
        offPage: 'até 3 marcadas abrem a página Backstage, e a mais nova, o Backstage na capa.',
      },
    ],
  },
  // The catalog of local artists (24/11/2026): one short profile each. The team's longer,
  // journalistic pieces are Entrevistas. Same page as an interview, without what only an
  // interview has (a headline, a pull quote, questions and answers).
  artistas: {
    name: 'artistas',
    file: 'data/artistas.json',
    label: 'Catálogo cultural',
    singular: 'artista',
    newLabel: 'Novo artista',
    searchLabel: 'Buscar artistas…',
    about: 'Um perfil de cada artista, com o básico: formação, área de atuação, principais trabalhos e redes sociais. É o catálogo dos artistas locais; as conversas mais longas vão no Backstage.',
    allLabel: 'Todos',
    route: 'catalogo-cultural', // the pages' address; the admin's routes and the files keep the name
    imageDir: 'images/artistas',
    titleKey: 'name',
    idFrom: (item) => item.name,
    sort: (a, b) => a.name.localeCompare(b.name, 'pt-BR'),
    fields: [
      { key: 'name', label: 'Nome', type: 'text', required: true, maxLength: 60, hint: 'Pessoa, banda ou coletivo.' },
      { key: 'role', label: 'O que faz', type: 'text', maxLength: 160, placeholder: 'Cantora e compositora' },
      AREA_FIELD,
      { key: 'date', label: 'Data', type: 'date', required: true, default: 'today', hint: 'Quando o perfil entrou no site. Não aparece no site: fica só de registro.', offPage: 'não aparece no site: fica só de registro de quando o perfil entrou.' },
      { key: 'photo', label: 'Retrato', type: 'image', slot: 'retrato' },
      { key: 'summary', label: 'Resumo', type: 'textarea', maxLength: 300, hint: 'Aparece nos cards e nas prévias de link.', offPage: 'aparece nos cards e nas prévias de link. Nesta página, só quando é diferente do começo do texto.' },
      { key: 'body', label: 'Perfil', type: 'markdown', hint: 'Formação, área de atuação, principais trabalhos.' },
      { key: 'video', label: 'Vídeo (YouTube)', type: 'url', placeholder: 'https://youtu.be/…' },
      {
        key: 'links', label: 'Redes e links', type: 'repeater', itemLabel: 'Link',
        fields: [
          { key: 'label', label: 'Texto', type: 'text', required: true, maxLength: 40, placeholder: 'Instagram' },
          { key: 'url', label: 'Endereço', type: 'url', required: true },
        ],
      },
      { key: 'author', label: 'Autoria', type: 'text', maxLength: 60 },
    ],
  },
  // Event coverage (#7, 24/11/2026): one album per event, 30 to 50 photos, for visitors to save
  // and post on Instagram. They stay for good, as the events do. The photos live in the bucket
  // (src/config.js MEDIA); this file only lists them.
  fotos: {
    name: 'fotos',
    file: 'data/fotos.json',
    label: 'Fotos',
    singular: 'álbum',
    newLabel: 'Novo álbum',
    about: 'A cobertura dos rolês: um álbum por evento, com as fotos que o público salva e posta no Instagram. Escolha o evento da agenda e adicione as fotos de uma vez.',
    allLabel: 'Todos',
    route: 'fotos',
    imageDir: 'images/fotos',
    titleKey: 'title',
    idFrom: (item) => [item.title, item.date].filter(Boolean).join(' '),
    sort: (a, b) => cmp(b.date, a.date) || cmp(a.title, b.title),
    fields: [
      {
        key: 'event', label: 'Evento da agenda', type: 'event', group: 'O rolê', hint: 'Puxa o nome, a data e o local. O álbum também aparece na página do evento. Rolê que não está na agenda? Deixe em branco e preencha abaixo.',
        offPage: 'liga o álbum a um evento da agenda: aparece o botão "O evento", e as fotos entram na página do evento.',
      },
      { key: 'title', label: 'Nome do álbum', type: 'text', required: true, maxLength: 90, group: 'O rolê', placeholder: 'Baile de Máscaras' },
      { key: 'date', label: 'Data', type: 'date', required: true, group: 'O rolê' },
      { key: 'venue', label: 'Local', type: 'text', maxLength: 60, group: 'O rolê', placeholder: 'Galpão 7' },
      { key: 'category', label: 'Tipo', type: 'text', suggestions: EVENT_TYPES, maxLength: 24, group: 'O rolê', placeholder: 'Show, festa…' },
      { key: 'photographer', label: 'Nome', type: 'text', maxLength: 60, group: 'Quem fotografou', placeholder: 'Quem fez as fotos' },
      {
        key: 'instagram', label: 'Instagram', type: 'text', maxLength: 80, group: 'Quem fotografou', placeholder: '@perfil',
        pattern: /^(@?[\w.]{1,30}|https?:\/\/(www\.)?instagram\.com\/[\w.]{1,30}\/?)$/i,
        patternMessage: 'use o @ do perfil, como @llama.etc.',
      },
      { key: 'photos', label: 'Fotos', type: 'photos', required: true, max: PHOTOS.max, hint: 'Arraste para mudar a ordem. Toque numa foto para escolher a capa ou tirar do álbum.' },
      { key: 'cover', label: 'Capa', type: 'hidden' },
    ],
  },
};

// The section pages' own texts (02/12/2026): the line under the title of the Agenda, Radar
// Cultural, Backstage, Catálogo cultural and Fotos pages, each page with its own small form in
// Páginas (and its own file, which can take more of the page's texts). Left empty, the page has
// none: the editors' choice. `collection` is the section the page lists: the admin draws that
// page in the preview, and gives the card that tab's icon.
const PAGE_LEAD = { key: 'lead', label: 'Texto embaixo do título', type: 'textarea', maxLength: 200, hint: 'Se ficar vazio, a página fica sem texto embaixo do título.' };

// In the order of the site's menu, which the Páginas tab follows.
export const SINGLETONS = {
  site: {
    name: 'site',
    file: 'data/site.json',
    label: 'Capa e contatos',
    fields: [
      {
        key: 'top', label: 'Botão do topo', type: 'group',
        hint: 'Fica no topo de todas as páginas e, no celular, embaixo do menu. Abre o WhatsApp com a mensagem pronta.',
        fields: [
          { key: 'label', label: 'Texto do botão', type: 'text', maxLength: 18, placeholder: 'Fale com a LLama' },
          { key: 'message', label: 'Mensagem pronta do WhatsApp', type: 'textarea', maxLength: 200, placeholder: 'Oi, LLama! Vim pelo site e queria falar sobre: ' },
        ],
      },
      {
        key: 'hero', label: 'Abertura da capa', type: 'group',
        fields: [
          { key: 'eyebrow', label: 'Linha de cima', type: 'text', maxLength: 50, placeholder: 'Agenda cultural · Dourados–MS' },
          { key: 'title', label: 'Título', type: 'text', maxLength: 40, placeholder: 'Cultura que faz' },
          { key: 'highlight', label: 'Final do título, em vermelho', type: 'text', maxLength: 24, placeholder: 'barulho.' },
          { key: 'text', label: 'Texto de apoio', type: 'textarea', maxLength: 220 },
        ],
      },
      {
        key: 'ribbons', label: 'Faixas que passam na capa', type: 'group',
        hint: 'Palavras curtas. Elas se repetem pela faixa, separadas por ✺.',
        fields: [
          { key: 'top', label: 'Faixa branca', type: 'strings', itemLabel: 'Palavra', maxLength: 30 },
          { key: 'bottom', label: 'Faixa escura', type: 'strings', itemLabel: 'Palavra', maxLength: 30 },
        ],
      },
      {
        key: 'agenda', label: 'Agenda na capa', type: 'group',
        hint: 'Embaixo dos próximos rolês. A página Agenda termina com a mesma chamada e o mesmo botão.',
        fields: [
          { key: 'text', label: 'Chamada', type: 'textarea', maxLength: 200, placeholder: 'Tem evento cultural em Dourados? Manda pra gente que a LLama Lab coloca na agenda — e no volume máximo.' },
          { key: 'button', label: 'Botão', type: 'text', maxLength: 26, placeholder: 'Enviar meu evento', hint: 'Abre o WhatsApp com a mensagem pronta de evento, que fica em "Chamada do rodapé".' },
        ],
      },
      {
        key: 'backstage', label: 'Backstage na capa', type: 'group',
        fields: [
          { key: 'text', label: 'Texto ao lado do título', type: 'textarea', maxLength: 200, placeholder: 'Papo reto com quem faz a cultura de Dourados acontecer — antes, durante e depois do show.' },
        ],
      },
      {
        key: 'fotos', label: 'Fotos na capa', type: 'group',
        fields: [
          {
            key: 'text', label: 'Texto ao lado do título', type: 'textarea', maxLength: 200, placeholder: 'Os rolês de Dourados pelas lentes da LLama Lab. Se achou? Salva, posta e marca a @llama.etc.',
            hint: 'Na faixa do último álbum, entre o Radar e o Contrate; sem álbum, a faixa não aparece. O texto da página Fotos é outro, em Páginas.',
          },
        ],
      },
      {
        key: 'cta', label: 'Chamada do rodapé', type: 'group',
        fields: [
          { key: 'line1', label: 'Linha 1', type: 'text', maxLength: 24, placeholder: 'Tem um rolê' },
          { key: 'line2', label: 'Linha 2', type: 'text', maxLength: 24, placeholder: 'rolando?' },
          { key: 'highlight', label: 'Linha 3, em vermelho', type: 'text', maxLength: 24, placeholder: 'A gente espalha.' },
          { key: 'text', label: 'Texto', type: 'textarea', maxLength: 260 },
          {
            key: 'eventLabel', label: 'Botão redondo', type: 'text', maxLength: 40, placeholder: 'Coloque seu evento na agenda',
            hint: 'Gira em volta do botão, no fim de todas as páginas. O tamanho da letra se ajusta ao texto, e um texto curto dá mais de uma volta. Abre o WhatsApp com a mensagem pronta de evento, logo abaixo.',
          },
          { key: 'eventMessage', label: 'Mensagem pronta do WhatsApp (evento)', type: 'textarea', maxLength: 200 },
          { key: 'interviewLabel', label: 'Link de entrevista', type: 'text', maxLength: 30, placeholder: 'Quero dar entrevista' },
          { key: 'interviewMessage', label: 'Mensagem pronta do WhatsApp (entrevista)', type: 'textarea', maxLength: 200, offPage: 'vai pronta no WhatsApp de quem toca no link de entrevista, que só aparece com um texto em "Link de entrevista".' },
        ],
      },
      {
        key: 'footer', label: 'Rodapé', type: 'group',
        fields: [
          { key: 'text', label: 'Texto embaixo do nome', type: 'textarea', maxLength: 220, hint: 'Aparece no rodapé de todas as páginas, embaixo de "LLama Lab".' },
        ],
      },
      {
        key: 'contact', label: 'Contatos e redes', type: 'group',
        fields: [
          { key: 'whatsapp', label: 'WhatsApp', type: 'text', maxLength: 20, hint: 'Só números, com DDI e DDD: 5567999999999.' },
          { key: 'email', label: 'E-mail', type: 'email' },
          { key: 'instagram', label: 'Instagram', type: 'text', maxLength: 40, hint: 'Só o usuário, sem @.' },
          { key: 'tiktok', label: 'TikTok', type: 'text', maxLength: 40, hint: 'Só o usuário, sem @.' },
          { key: 'youtube', label: 'YouTube', type: 'url' },
          { key: 'spotify', label: 'Spotify', type: 'url' },
          { key: 'cnpj', label: 'CNPJ', type: 'text', maxLength: 20, hint: 'Aparece no rodapé.' },
        ],
      },
      {
        key: 'radio', label: 'Rádio', type: 'group',
        hint: 'O rádio fica embaixo de todas as páginas: cada playlist do Spotify vira uma estação do dial, na ordem daqui. Sem estações, o rádio sai do site.',
        offPage: 'o rádio fica de fora da prévia.',
        fields: [
          {
            key: 'stations', label: 'Estações', type: 'repeater', itemLabel: 'Estação', max: 12,
            fields: [
              { key: 'name', label: 'Nome no dial', type: 'text', required: true, maxLength: 18, placeholder: 'Indie' },
              {
                key: 'url', label: 'Link da playlist no Spotify', type: 'url', required: true, placeholder: 'https://open.spotify.com/playlist/…',
                hint: 'No Spotify: ⋯ na playlist → Compartilhar → Copiar link da playlist. A playlist precisa ser pública.',
                pattern: SPOTIFY_PLAYLIST, patternMessage: 'cole o link de uma playlist do Spotify (open.spotify.com/playlist/…).',
              },
            ],
          },
        ],
      },
      {
        key: 'app', label: 'Convite para instalar o app', type: 'group',
        hint: 'Uma faixa embaixo do menu, em todas as páginas, para quem ainda não instalou o app: só nos navegadores que instalam (Chrome, Edge, Samsung Internet) e no iPhone, onde o botão mostra o caminho. Aparece na segunda página ou depois de 30 segundos no site, e quem fecha só vê de novo depois de 30 dias.',
        offPage: 'aparece numa faixa embaixo do menu, só para quem pode instalar o app, e fica de fora da prévia.',
        fields: [
          { key: 'title', label: 'Chamada', type: 'text', maxLength: 30, hint: 'Curta: até uns 20 caracteres cabem numa linha no celular.', placeholder: 'Quer o app da LLama?' },
          { key: 'phone', label: 'Linha no celular', type: 'text', maxLength: 60, placeholder: 'A agenda num toque, até sem internet.' },
          { key: 'computer', label: 'Linha no computador', type: 'text', maxLength: 60, placeholder: 'Ícone e janela própria, até sem internet.' },
        ],
      },
      {
        key: 'seo', label: 'Busca e prévias de link', type: 'group',
        offPage: 'aparece na aba do navegador, no Google e nas prévias de link, não na página.',
        fields: [
          { key: 'title', label: 'Título do site', type: 'text', maxLength: 70 },
          { key: 'description', label: 'Descrição', type: 'textarea', maxLength: 200 },
        ],
      },
    ],
  },

  // The Agenda page also has the strip of the highlights (03/12/2026). Its texts fall back to
  // these placeholders when left empty.
  'pagina-agenda': {
    name: 'pagina-agenda',
    file: 'data/pagina-agenda.json',
    label: 'Agenda',
    route: 'agenda',
    collection: 'agenda',
    fields: [
      PAGE_LEAD,
      {
        key: 'highlights', label: 'Destaques do mês', type: 'group',
        hint: 'A faixa no topo da página, com os próximos eventos marcados como Destaque, até 5. Se um texto ficar vazio, volta o de sempre.',
        offPage: 'a faixa só aparece quando algum evento que ainda vai rolar está marcado como Destaque.',
        fields: [
          { key: 'eyebrow', label: 'Linha de cima', type: 'text', maxLength: 40, placeholder: 'Não dá pra perder' },
          { key: 'title', label: 'Título', type: 'text', maxLength: 30, placeholder: 'Destaques do mês' },
        ],
      },
      {
        key: 'invite', label: 'Convite na faixa', type: 'group',
        hint: 'O último cartão da faixa, enquanto ela tem menos de 5 eventos. O botão abre o WhatsApp com a mensagem pronta. Se um texto ficar vazio, volta o de sempre.',
        offPage: 'o convite só aparece na faixa dos destaques, enquanto ela tem menos de 5 eventos.',
        fields: [
          { key: 'title', label: 'Título', type: 'text', maxLength: 24, placeholder: 'Seu evento aqui' },
          { key: 'text', label: 'Texto', type: 'textarea', maxLength: 120, placeholder: 'Quer o seu rolê nos destaques da agenda? Fala com a LLama.' },
          { key: 'button', label: 'Botão', type: 'text', maxLength: 18, placeholder: 'Fale com a LLama' },
          { key: 'message', label: 'Mensagem pronta do WhatsApp', type: 'textarea', maxLength: 200, placeholder: 'Oi, LLama! Quero colocar meu evento nos Destaques do mês da agenda: ' },
        ],
      },
    ],
  },

  'pagina-radar-cultural': {
    name: 'pagina-radar-cultural',
    file: 'data/pagina-radar-cultural.json',
    label: 'Radar Cultural',
    route: 'radar-cultural',
    collection: 'noticias',
    fields: [PAGE_LEAD],
  },

  'pagina-backstage': {
    name: 'pagina-backstage',
    file: 'data/pagina-backstage.json',
    label: 'Backstage',
    route: 'backstage',
    collection: 'entrevistas',
    fields: [PAGE_LEAD],
  },

  'pagina-artistas': {
    name: 'pagina-artistas',
    file: 'data/pagina-artistas.json',
    label: 'Catálogo cultural',
    route: 'catalogo-cultural',
    collection: 'artistas',
    fields: [PAGE_LEAD],
  },

  'pagina-fotos': {
    name: 'pagina-fotos',
    file: 'data/pagina-fotos.json',
    label: 'Fotos',
    route: 'fotos',
    collection: 'fotos',
    fields: [PAGE_LEAD],
  },

  // The team as a show's line-up (08/12/2026), then what the LLama is and does, then the way to
  // Contrate, whose name and services come from that page's form.
  sobre: {
    name: 'sobre',
    file: 'data/sobre.json',
    label: 'Sobre',
    route: 'sobre',
    imageDir: 'images/paginas',
    fields: [
      { key: 'title', label: 'Título', type: 'text', required: true, maxLength: 40, hint: 'Pequeno, em cima dos nomes. É também o nome da página na aba do navegador, na busca e nas prévias de link.' },
      {
        key: 'team', label: 'Equipe', type: 'repeater', itemLabel: 'Pessoa', max: 6,
        hint: 'No palco, na ordem daqui: quem está na frente tem o nome aceso, o cartaz em cima da pilha e a luz na sua cor. Os cartazes também fecham a página Contrate.',
        fields: [
          { key: 'name', label: 'Nome', type: 'text', required: true, maxLength: 28, placeholder: 'Nome e sobrenome' },
          { key: 'roles', label: 'O que faz', type: 'text', maxLength: 90, placeholder: 'Designer, Fotógrafa', hint: 'Separe com vírgulas.' },
          { key: 'poster', label: 'Cartaz', type: 'image', slot: 'cartaz', hint: 'Em pé, no tamanho de um post do Instagram (1080 × 1350): assim entra inteiro, sem corte.' },
          { key: 'color', label: 'Cor do nome e da luz', type: 'choice', options: Object.entries(LIGHTS).map(([key, l]) => [key, l.name]) },
        ],
      },
      { key: 'phrase', label: 'Frase grande', type: 'textarea', maxLength: 160 },
      {
        key: 'highlight', label: 'Em vermelho na frase', type: 'text', maxLength: 60, placeholder: 'as ruas, as redes',
        hint: 'Opcional. Um ou mais trechos da frase, separados por vírgulas.', offPage: 'só aparece quando é um trecho da frase grande.',
      },
      { key: 'lead', label: 'Abertura', type: 'textarea', maxLength: 300, hint: 'Também vai nas prévias de link.' },
      { key: 'body', label: 'Texto', type: 'markdown' },
      {
        key: 'does', label: 'O que a gente faz', type: 'group',
        fields: [
          { key: 'title', label: 'Título', type: 'text', maxLength: 40, placeholder: 'O que a gente faz' },
          {
            key: 'items', label: 'Lista', type: 'repeater', itemLabel: 'Item', max: 8,
            fields: [
              { key: 'name', label: 'Nome', type: 'text', required: true, maxLength: 24, placeholder: 'Agenda cultural' },
              { key: 'text', label: 'Descrição', type: 'textarea', maxLength: 160 },
              {
                key: 'page', label: 'Leva para', type: 'choice', options: NAV.filter((n) => n.key !== 'sobre').map((n) => [n.key, n.label]),
                hint: 'A página que abre com um toque no item. Sem nenhuma marcada, ele não é um link.',
              },
            ],
          },
        ],
      },
      { key: 'call', label: 'Chamada para o Contrate', type: 'textarea', maxLength: 80, placeholder: 'E aí, já pensou em criar algo com a gente?', hint: 'No fim da página, com os serviços da página Contrate ao lado.' },
    ],
  },

  // Each service with a scene of what it delivers (08/12/2026), then the call and the way to Sobre,
  // with the team's posters from that page's form.
  contrate: {
    name: 'contrate',
    file: 'data/contrate.json',
    label: 'Contrate',
    route: 'contrate',
    imageDir: 'images/paginas',
    fields: [
      { key: 'title', label: 'Título', type: 'text', required: true, maxLength: 40 },
      { key: 'lead', label: 'Abertura', type: 'textarea', maxLength: 300 },
      {
        key: 'services', label: 'Serviços', type: 'repeater', itemLabel: 'Serviço',
        hint: 'Na capa e na página Sobre aparecem só os nomes, que levam à descrição de cada um aqui. A abertura e a chamada final também vão para a capa.',
        fields: [
          { key: 'title', label: 'Nome', type: 'text', required: true, maxLength: 50 },
          { key: 'text', label: 'Descrição', type: 'textarea', maxLength: 400 },
          {
            key: 'scene', label: 'Cena', type: 'choice', options: [['redes', 'Celular e calendário'], ['evento', 'Cartazes e ingresso'], ['marca', 'Mesa da marca'], ['imprensa', 'Jornais']],
            hint: 'O desenho ao lado do texto, que também dá a cor do fundo. Sem cena, o serviço fica só com o texto.',
          },
        ],
      },
      { key: 'serviceLabel', label: 'Botão de cada serviço', type: 'text', maxLength: 24, placeholder: 'Quero esse', hint: 'Abre o WhatsApp com a mensagem pronta daqui de baixo e o nome do serviço no fim.' },
      { key: 'body', label: 'Texto extra', type: 'markdown' },
      { key: 'ctaText', label: 'Chamada final', type: 'textarea', maxLength: 200 },
      { key: 'ctaLabel', label: 'Botão da chamada final', type: 'text', maxLength: 30 },
      { key: 'ctaMessage', label: 'Mensagem pronta do WhatsApp', type: 'textarea', maxLength: 200 },
    ],
  },
};

export const ALL_TYPES = { ...COLLECTIONS, ...SINGLETONS };

function cmp(a, b) {
  return String(a || '').localeCompare(String(b || ''));
}

// An empty value for a field, used for new items and for missing keys.
export function emptyValue(field) {
  switch (field.type) {
    case 'boolean': return false;
    case 'image': return null;
    case 'strings':
    case 'photos':
    case 'repeater': return [];
    case 'group': return emptyItem(field.fields);
    default: return '';
  }
}

export function emptyItem(fields, today = '') {
  const item = {};
  for (const field of fields) {
    if (field.default === 'today') item[field.key] = today;
    else if (field.default !== undefined) item[field.key] = field.default;
    else item[field.key] = emptyValue(field);
  }
  return item;
}

// Fill missing keys and drop unknown ones so items always have the same shape
// and the same key order (keeps the JSON diffs clean).
export function normalize(fields, value) {
  const src = value && typeof value === 'object' ? value : {};
  const out = {};
  if ('id' in src) out.id = String(src.id);
  for (const field of fields) {
    const v = src[field.key];
    out[field.key] = normalizeValue(field, v);
  }
  return out;
}

function normalizeValue(field, v) {
  switch (field.type) {
    case 'boolean': return v === true;
    case 'image': {
      if (!v || typeof v !== 'object' || !v.src) return null;
      const img = { src: String(v.src), alt: String(v.alt || ''), w: Number(v.w) || 0, h: Number(v.h) || 0 };
      if (v.credit) img.credit = String(v.credit);
      if (v.focus) img.focus = String(v.focus);
      return img;
    }
    case 'strings': return Array.isArray(v) ? v.map((s) => String(s ?? '')) : [];
    case 'photos': {
      if (!Array.isArray(v)) return [];
      return v.filter((p) => p && typeof p === 'object' && p.src)
        .map((p) => ({ src: String(p.src), thumb: String(p.thumb || p.src), w: Number(p.w) || 0, h: Number(p.h) || 0 }));
    }
    case 'repeater': return Array.isArray(v) ? v.map((row) => normalize(field.fields, row)) : [];
    case 'group': return normalize(field.fields, v);
    default: return v === undefined || v === null ? '' : String(v);
  }
}

// Returns a list of { path, message } problems; empty when valid.
export function validate(fields, value, path = '') {
  const problems = [];
  for (const field of fields) {
    const v = value ? value[field.key] : undefined;
    const p = path ? `${path}.${field.key}` : field.key;
    if (field.required && isBlank(field, v)) {
      problems.push({ path: p, field, message: `${field.label}: obrigatório.` });
      continue;
    }
    if (isBlank(field, v)) continue;
    if ((field.type === 'text' || field.type === 'textarea') && field.maxLength && String(v).length > field.maxLength) {
      problems.push({ path: p, field, message: `${field.label}: no máximo ${field.maxLength} caracteres.` });
    }
    if (field.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(v)) problems.push({ path: p, field, message: `${field.label}: data inválida.` });
    if (field.type === 'time' && !/^\d{2}:\d{2}$/.test(v)) problems.push({ path: p, field, message: `${field.label}: horário inválido.` });
    if (field.type === 'url' && !/^https?:\/\/\S+$/i.test(v)) problems.push({ path: p, field, message: `${field.label}: use um endereço completo, começando com https://` });
    else if (field.pattern && !field.pattern.test(String(v).trim())) problems.push({ path: p, field, message: `${field.label}: ${field.patternMessage || 'formato inválido.'}` });
    if ((field.type === 'repeater' || field.type === 'photos') && field.max && v.length > field.max) problems.push({ path: p, field, message: `${field.label}: no máximo ${field.max}.` });
    if (field.type === 'areas') {
      const list = commaList(v);
      if (field.max && list.length > field.max) problems.push({ path: p, field, message: `${field.label}: no máximo ${field.max}.` });
      if (field.maxLength && list.some((a) => a.length > field.maxLength)) problems.push({ path: p, field, message: `${field.label}: cada uma com no máximo ${field.maxLength} caracteres.` });
    }
    if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) problems.push({ path: p, field, message: `${field.label}: e-mail inválido.` });
    if (field.type === 'choice' && !field.options.some(([key]) => key === v)) problems.push({ path: p, field, message: `${field.label}: escolha uma das opções.` });
    if (field.type === 'strings' && field.maxLength) {
      v.forEach((s, i) => {
        if (String(s).length > field.maxLength) problems.push({ path: `${p}.${i}`, field, message: `${field.itemLabel || field.label} ${i + 1}: no máximo ${field.maxLength} caracteres.` });
      });
    }
    if (field.type === 'group') problems.push(...validate(field.fields, v, p));
    if (field.type === 'repeater') v.forEach((row, i) => problems.push(...validate(field.fields, row, `${p}.${i}`)));
  }
  return problems;
}

function isBlank(field, v) {
  if (v === undefined || v === null) return true;
  if (field.type === 'image') return !v.src;
  if (field.type === 'strings' || field.type === 'repeater' || field.type === 'photos') return v.length === 0;
  if (field.type === 'boolean' || field.type === 'group') return false;
  return String(v).trim() === '';
}
