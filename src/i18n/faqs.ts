import type { SupportedLocale } from './ui';
import { LOCALES } from './ui';
import { useTranslations } from './utils';

export interface FaqEntry {
  q: string;
  aHtml: string;
}

export function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

export function buildLocaleHomeSchema(locale: SupportedLocale) {
  const t = useTranslations(locale);
  const path = locale === 'en' ? '/' : `/${locale}/`;
  const canonicalUrl = `https://nosleeppage.com${path}`;
  const langTag = locale === 'en' ? 'en-US' : locale === 'zh' ? 'zh-Hans' : locale;
  const faqs = LOCALIZED_FAQS[locale] ?? LOCALIZED_FAQS.en;

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'WebSite',
      '@id': `${canonicalUrl}#website`,
      'url': canonicalUrl,
      'name': locale === 'en' ? 'NoSleep' : `NoSleep ${LOCALES[locale].name}`,
      'description': t('site.description'),
      'inLanguage': langTag,
    },
    {
      '@type': 'WebApplication',
      '@id': `${canonicalUrl}#webapp`,
      'url': canonicalUrl,
      'name': t('site.title'),
      'description': t('site.description'),
      'applicationCategory': 'UtilitiesApplication',
      'operatingSystem': 'All',
      'browserRequirements': 'Requires JavaScript and Screen Wake Lock API support',
      'inLanguage': langTag,
      'offers': {
        '@type': 'Offer',
        'price': '0',
        'priceCurrency': 'USD',
      },
      'author': {
        '@type': 'Person',
        'name': 'Atharva Mahamuni',
        'url': 'https://twitter.com/athmatwt',
      },
    },
  ];

  // Keep existing FAQPage on previously published locales; omit on newly added locales per SEO quality gates
  if (locale !== 'ko') {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${canonicalUrl}#faq`,
      'inLanguage': langTag,
      'mainEntity': faqs.map((item) => ({
        '@type': 'Question',
        'name': item.q,
        'acceptedAnswer': {
          '@type': 'Answer',
          'text': stripHtml(item.aHtml),
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export const LOCALIZED_FAQS: Record<SupportedLocale, FaqEntry[]> = {
  en: [
    {
      q: 'How does NoSleep prevent my screen from turning off or locking?',
      aHtml:
        'NoSleep uses the W3C Screen Wake Lock API supported natively in modern web browsers. When enabled, it informs your operating system that the active browser tab requires the display to remain active, preventing lock screens, dimming, and sleep without needing administrative privileges or native software downloads. Learn more in our comprehensive guide to <a href="/prevent-screen-sleep/">prevent screen sleep</a> across all devices.',
    },
    {
      q: 'Can I keep my screen on for a corporate work laptop without administrator rights?',
      aHtml:
        'Yes. Enterprise IT departments often lock down system timeout settings and block executable files like Caffeine or Amphetamine. NoSleep runs 100% inside your standard browser (Chrome, Edge, Safari, Firefox), enabling a safe "no screen off" session with zero admin privileges required. See our dedicated guide for <a href="/for/work-laptops/">corporate work laptops</a>.',
    },
    {
      q: 'What is the difference between a "no screen off" browser tool and changing OS settings?',
      aHtml:
        'Changing system display timeouts permanently leaves your computer awake even after you leave your desk, creating security vulnerabilities and battery drain. NoSleep only keeps your display active while this browser tab remains frontmost, automatically restoring your normal system sleep timeout when closed. You can safely <a href="/keep-screen-on/">keep your screen on</a> or use our <a href="/no-screen-off/">no screen off tool</a> on demand.',
    },
    {
      q: 'Does screen wake lock work when I minimize or switch to another application?',
      aHtml:
        'Per official browser security and battery protection specifications, the Screen Wake Lock API automatically suspends when a tab is minimized or hidden. However, NoSleep immediately and automatically re-acquires the wake lock as soon as the tab becomes visible again.',
    },
    {
      q: 'Is NoSleep private and account-free?',
      aHtml:
        'Yes. NoSleep requires no user accounts, sets no advertising or cross-site tracking cookies, and processes all wake locks, ambient sound synthesis, and timers strictly in your local browser. Your custom presets remain saved only in local browser storage.',
    },
    {
      q: 'Why use NoSleep instead of YouTube 10-hour black screen videos?',
      aHtml:
        'YouTube video streams consume excessive internet bandwidth (hundreds of megabytes), drain battery power through continuous video decoding, and frequently interrupt deep focus with loud video advertisements. NoSleep uses lightweight Canvas rendering and in-memory Web Audio synthesis, consuming over 95% less CPU and zero video bandwidth.',
    },
    {
      q: 'How do I keep my computer awake while running AI agents like Claude Code, Cursor, or long terminal scripts?',
      aHtml:
        'When your screen sleeps, macOS and Windows suspend background threads and drop WebSocket connections, causing autonomous coding agents (Claude Code, Cursor, Devin) or local LLMs (Ollama) to terminate. Leaving NoSleep active in a browser tab prevents the OS from entering sleep or App Nap. Explore our specialized solutions for <a href="/for/ai-agents/">autonomous AI agents</a> and <a href="/for/developers/">developer workstations</a>.',
    },
    {
      q: 'Can I use NoSleep offline?',
      aHtml:
        'Yes. NoSleep is built as a Progressive Web App (PWA) with a static service worker cache. Once loaded, the core shell, timer engine, and procedural sound generators work completely offline with zero active internet connection.',
    },
  ],

  pt: [
    {
      q: 'Como manter a tela ligada online sem instalar programas?',
      aHtml:
        'O NoSleep usa a API nativa <strong>W3C Screen Wake Lock</strong> dos navegadores modernos (Chrome, Edge, Safari e Firefox). Ao clicar em <em>Manter Tela Ligada</em>, o navegador avisa o Windows, macOS, Android ou iOS para não desligar o monitor nem bloquear a tela — sem baixar arquivos ou instalar aplicativos. Confira também nosso guia <a href="/keep-screen-on/">Keep Screen On</a>.',
    },
    {
      q: 'Funciona em notebook da empresa com configurações bloqueadas por TI?',
      aHtml:
        'Sim. Muitas empresas bloqueiam o painel de energia do Windows e impedem a instalação de programas como Caffeine ou Mouse Jiggler. Como o NoSleep roda 100% dentro do navegador, não exige permissão de administrador, não altera o registro do sistema e funciona em segundos. Veja detalhes na página <a href="/for/work-laptops/">Work Laptops</a>.',
    },
    {
      q: 'Isso ajuda a manter o status ativo no Microsoft Teams ou Slack?',
      aHtml:
        'Quando a tela do computador desliga ou entra em suspensão, o sistema congela processos em segundo plano e muda seu status para ausente. Manter esta aba aberta e visível impede que o sistema entre em modo de suspensão sem hardware externo ou scripts suspeitos. Conheça também nosso <a href="/focus/pomodoro/">Timer Pomodoro com tela sempre ativa</a>.',
    },
    {
      q: 'Por que usar o NoSleep em vez de vídeos de 10 horas no YouTube?',
      aHtml:
        'Vídeos longos no YouTube consomem centenas de megabytes de internet, exigem decodificação contínua de vídeo que esquenta o notebook, gastam muita bateria e interrompem seu foco com anúncios. O NoSleep utiliza renderização leve em Canvas e síntese de áudio local, economizando mais de 95% de CPU e zero banda de vídeo.',
    },
    {
      q: 'O bloqueio de suspensão funciona se eu minimizar o navegador?',
      aHtml:
        'Por padrão de segurança dos navegadores, a API Screen Wake Lock pausa automaticamente se a janela for totalmente minimizada, evitando gasto acidental de bateria. Assim que a aba volta a ficar visível na tela (mesmo em segundo plano parcial ou monitor secundário), o NoSleep reativa a proteção na hora. Veja como <a href="/prevent-screen-sleep/">evitar suspensão da tela</a> em vários monitores.',
    },
    {
      q: 'O NoSleep funciona offline no celular, tablet e computador?',
      aHtml:
        'Sim. O NoSleep é um Progressive Web App (PWA) que funciona sem internet após o primeiro carregamento, incluindo os sons ambientes (chuva, oceano, ruído marrom) e o timer de foco. Tudo roda localmente no seu dispositivo com privacidade e sem criar conta.',
    },
  ],

  zh: [
    {
      q: '如何在不安装任何软件的情况下让电脑或手机屏幕保持常亮？',
      aHtml:
        'NoSleep 基于现代浏览器原生的 <strong>W3C Screen Wake Lock API</strong>。只需点击网页中央的「保持屏幕常亮」，浏览器就会向 Windows、macOS、Android 或 iOS 系统发出唤醒锁请求，防止屏幕自动熄灭、变暗或锁屏，无需下载 .exe/.dmg 客户端。更多技巧请参阅 <a href="/keep-screen-on/">Keep Screen On 指南</a>。',
    },
    {
      q: '公司办公电脑没有管理员权限（被 IT 锁死休眠时间）可以用吗？',
      aHtml:
        '完全可以。企业电脑通常通过组策略（GPO）或 MDM 限制修改系统电源设置，并禁止安装 Caffeine、向日葵或鼠标抖动器等第三方软件。NoSleep 纯网页运行在浏览器沙盒内，零安装、零管理员权限即可安全防熄屏。详情请见 <a href="/for/work-laptops/">企业办公防休眠方案</a>。',
    },
    {
      q: '为什么比播放 B站 / YouTube 10 小时黑屏视频更省电？',
      aHtml:
        '在线循环视频需要持续消耗流量和 GPU 视频解码，导致笔记本电脑发热、风扇狂转和电池快速掉电，还经常弹出广告。NoSleep 使用极简 Canvas 2D 渲染和本地内存 Web Audio 音频合成，相比视频方案节省超过 95% 的 CPU 与带宽消耗。',
    },
    {
      q: '运行 Claude Code、Cursor AI Agent 或长时间代码编译时如何防止断连？',
      aHtml:
        '当 macOS 进入 App Nap 或 Windows 进入 Modern Standby 睡眠时，后台进程和 WebSocket 长连接会被挂起导致 AI 编程代理或构建任务中断。保持 NoSleep 标签页可见激活即可阻止系统休眠。查看 <a href="/for/ai-agents/">AI Agents 防休眠方案</a> 与 <a href="/for/developers/">开发者工作站指南</a>。',
    },
    {
      q: '切换窗口或最小化浏览器时，屏幕常亮还有效吗？',
      aHtml:
        '根据 W3C 浏览器安全与省电规范，当包含 NoSleep 的标签页被完全最小化或隐藏在全屏窗口之后时，唤醒锁会暂时挂起；一旦标签页重新处于可见状态（例如分屏放置或副屏打开），NoSleep 会自动无感重新获取唤醒锁。了解更多 <a href="/prevent-screen-sleep/">系统防休眠原理</a>。',
    },
    {
      q: 'NoSleep 是否免费且支持离线使用？',
      aHtml:
        '完全免费且无需注册账号。所有白噪音/雨声合成、番茄钟（<a href="/focus/pomodoro/">Pomodoro 专注模式</a>）和 4-7-8 呼吸练习均支持 PWA 离线缓存，所有核心功能与设置仅保存在您的本地浏览器中。',
    },
  ],

  es: [
    {
      q: '¿Cómo mantengo la pantalla encendida online sin instalar programas?',
      aHtml:
        'NoSleep utiliza la API nativa <strong>W3C Screen Wake Lock</strong> de los navegadores modernos. Al pulsar <em>Mantener Pantalla Activa</em>, el navegador indica a Windows, macOS, iOS o Android que no apague ni bloquee la pantalla mientras esta pestaña permanezca visible, sin descargas ni permisos de administrador. Consulte la guía <a href="/keep-screen-on/">Keep Screen On</a>.',
    },
    {
      q: '¿Funciona en el portátil de trabajo si la empresa bloquea los ajustes de energía?',
      aHtml:
        'Sí. Muchas redes corporativas restringen los cambios de energía y bloquean utilidades como Caffeine. NoSleep funciona 100% dentro de Chrome, Edge, Safari o Firefox sin ejecutables ni permisos de administrador. Más información en <a href="/for/work-laptops/">Work Laptops</a>.',
    },
    {
      q: '¿Por qué es mejor que un vídeo negro de 10 horas en YouTube?',
      aHtml:
        'Un vídeo de 10 horas consume gigabytes de datos, fuerza la decodificación de vídeo y agota la batería rápidamente con anuncios inesperados. NoSleep usa gráficos ligeros en Canvas y síntesis local Web Audio, reduciendo el consumo de CPU en más de un 95%.',
    },
    {
      q: '¿Se puede usar sin conexión y combina temporizador Pomodoro?',
      aHtml:
        'Sí. NoSleep es una PWA gratuita que funciona sin conexión tras la primera carga e incluye lluvia ambiental, ruido marrón y <a href="/focus/pomodoro/">temporizador Pomodoro con respiración guiada</a>.',
    },
  ],

  de: [
    {
      q: 'Wie halte ich den Bildschirm online aktiv, ohne Software zu installieren?',
      aHtml:
        'NoSleep nutzt die standardisierte <strong>W3C Screen Wake Lock API</strong> moderner Browser (Chrome, Edge, Safari, Firefox). Ein Klick auf <em>Bildschirm aktiv halten</em> verhindert Abdunkeln und Ruhezustand unter Windows, macOS, iOS und Android ganz ohne Downloads. Siehe auch <a href="/prevent-screen-sleep/">Prevent Screen Sleep</a>.',
    },
    {
      q: 'Funktioniert das auf einem Firmen-Laptop ohne Admin-Rechte?',
      aHtml:
        'Ja. Da NoSleep vollständig in der Browser-Sandbox läuft, werden weder Administratorrechte noch Registry-Änderungen oder ausführbare Dateien (wie Caffeine oder Amphetamine) benötigt. Weitere Details unter <a href="/for/work-laptops/">Work Laptops</a>.',
    },
    {
      q: 'Warum ist NoSleep sparsamer als 10-Stunden-YouTube-Videos?',
      aHtml:
        'Dauerhafte Videostreams belasten Netzwerk und Video-Decoder stark und werden durch Werbung unterbrochen. NoSleep verwendet leichtes Canvas-Rendering und lokale Audio-Synthese mit über 95% weniger CPU-Last.',
    },
    {
      q: 'Funktioniert NoSleep offline und beim Programmieren mit KI-Agenten?',
      aHtml:
        'Ja. Als Progressive Web App funktioniert NoSleep nach dem Laden auch offline – ideal für <a href="/for/ai-agents/">AI-Agenten & lange Builds</a> sowie den integrierten <a href="/focus/pomodoro/">Pomodoro-Fokusmodus</a>.',
    },
  ],

  fr: [
    {
      q: 'Comment garder l’écran allumé sans installer de logiciel ?',
      aHtml:
        'NoSleep utilise l’API standard <strong>W3C Screen Wake Lock</strong> intégrée aux navigateurs modernes. Un clic empêche la mise en veille et le verrouillage sur Windows, macOS, iPad et Android sans téléchargement ni droits administrateur. Voir aussi <a href="/keep-screen-on/">Keep Screen On</a>.',
    },
    {
      q: 'Puis-je l’utiliser sur un ordinateur professionnel verrouillé par la DSI ?',
      aHtml:
        'Oui. Contrairement aux utilitaires natifs bloqués par les politiques d’entreprise, NoSleep fonctionne 100% dans Chrome, Edge, Safari ou Firefox sans installation. Consultez le guide <a href="/for/work-laptops/">Work Laptops</a>.',
    },
    {
      q: 'Pourquoi NoSleep remplace-t-il avantageusement les vidéos YouTube de 10 heures ?',
      aHtml:
        'Les vidéos en boucle consomment de la bande passante, chauffent le processeur et coupent la concentration avec des publicités. NoSleep repose sur Canvas 2D et Web Audio local, avec plus de 95% de charge CPU en moins.',
    },
    {
      q: 'Est-ce gratuit, privé et disponible hors ligne ?',
      aHtml:
        'Oui, sans compte ni suivi publicitaire. L’application PWA et le <a href="/focus/pomodoro/">minuteur Pomodoro</a> fonctionnent même sans connexion Internet.',
    },
  ],

  ja: [
    {
      q: 'ソフトをインストールせずに画面のスリープを防止できますか？',
      aHtml:
        'はい。NoSleepはモダンブラウザ標準の <strong>W3C Screen Wake Lock API</strong> を使用しており、Windows・Mac・iPad・Androidでアプリを入れずに画面の自動消灯やロックを防止します。<a href="/prevent-screen-sleep/">画面スリープ防止ガイド</a>もご覧ください。',
    },
    {
      q: '管理者権限のない会社のパソコンでも使えますか？',
      aHtml:
        'はい。ブラウザのサンドボックス内で動作するため、exeファイルのインストールやシステム設定変更が制限された企業PCでもそのまま利用できます。詳しくは <a href="/for/work-laptops/">社内PC向けガイド</a> を参照してください。',
    },
    {
      q: 'YouTubeの10時間真っ暗動画より優れている点は何ですか？',
      aHtml:
        '動画ストリーミングは通信量とバッテリーを大量消費し、広告で中断されることがあります。NoSleepは軽量Canvas描画とブラウザ内音声合成によりCPU負荷を95%以上削減します。',
    },
    {
      q: 'AIエージェント実行中やオフラインでも利用できますか？',
      aHtml:
        'はい。PWA対応によりオフラインで動作し、<a href="/for/ai-agents/">AIエージェント・長時間ビルド時のスリープ防止</a>や<a href="/focus/pomodoro/">ポモドーロタイマー</a>にも最適です。',
    },
  ],

  ko: [
    {
      q: '프로그램을 설치하지 않고도 모니터 화면 꺼짐을 막을 수 있나요?',
      aHtml:
        '네. NoSleep은 최신 브라우저(Chrome, Edge, Safari, Firefox)에 내장된 <strong>W3C Screen Wake Lock API</strong>를 사용합니다. 화면 중앙의 <em>화면 꺼짐 방지 켜기</em>를 누르면 exe·dmg 설치나 관리자 권한 없이도 Windows, Mac, iPad, 스마트폰 디스플레이가 꺼지지 않고 유지됩니다. <a href="/keep-screen-on/">Keep Screen On 상세 안내</a>도 확인해 보세요.',
    },
    {
      q: '보안 정책이 걸린 회사 업무용 노트북에서도 작동하나요?',
      aHtml:
        '작동합니다. 사내 그룹 정책(GPO/MDM) 때문에 전원 설정을 바꿀 수 없거나 마우스 지글러·Caffeine 설치가 차단된 환경에서도 브라우저 샌드박스 내부에서만 실행되므로 안전하게 화면 잠금을 예방할 수 있습니다. <a href="/for/work-laptops/">업무용 노트북 가이드</a>에서 자세히 다룹니다.',
    },
    {
      q: '유튜브 10시간 검은 화면 영상 대신 NoSleep을 써야 하는 이유는 무엇인가요?',
      aHtml:
        '10시간 동영상을 재생하면 수백 MB~수 GB의 네트워크 데이터와 GPU 디코딩 전력을 계속 소모하고, 중간 광고 소리로 집중력이 깨집니다. NoSleep은 가벼운 Canvas 2D와 브라우저 내 오디오 합성만 사용해 CPU·배터리 소모를 95% 이상 줄여 줍니다.',
    },
    {
      q: '창을 최소화하거나 다른 화면으로 전환해도 화면 유지가 계속되나요?',
      aHtml:
        'W3C 브라우저 보안 및 배터리 보호 표준에 따라, 탭이 완전히 가려지거나 최소화되면 Wake Lock은 잠시 일시중지됩니다. 하지만 분할 화면이나 보조 모니터로 이 탭이 다시 보이기 시작하면 즉시 자동으로 화면 켜짐 상태를 다시 확보합니다. <a href="/prevent-screen-sleep/">절전 동작 원리 보기</a>.',
    },
    {
      q: 'Claude Code, Cursor 같은 AI 에이전트나 긴 터미널 빌드 중에도 도움이 되나요?',
      aHtml:
        '네. macOS App Nap이나 Windows 모던 스탠바이로 디스플레이가 잠들면 백그라운드 WebSocket 연결이나 빌드 스레드가 멈출 수 있습니다. NoSleep 탭을 한쪽에 켜 두면 OS 절전을 막아 안정적으로 작업을 마칠 수 있습니다. <a href="/for/ai-agents/">AI 에이전트 가이드</a>를 참고하세요.',
    },
    {
      q: '오프라인이나 뽀모도로 공부 타이머로도 활용할 수 있나요?',
      aHtml:
        '물론입니다. PWA 오프라인 캐시를 지원하므로 한 번 로드하면 인터넷 없이도 빗소리·브라운 노이즈와 <a href="/focus/pomodoro/">4-7-8 호흡 뽀모도로 타이머</a>를 무료·무계정으로 사용할 수 있습니다.',
    },
  ],
};
