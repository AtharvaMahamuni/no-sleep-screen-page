import type { SupportedLocale } from './ui';

export interface UseCaseCard {
  title: string;
  bodyHtml: string;
}

export interface ComparisonRow {
  method: string;
  adminRights: string;
  cpuBattery: string;
  privacy: string;
}

export interface LocalizedLandingContent {
  h1: string;
  lead: string;
  directAnswerBadge: string;
  directAnswerHtml: string;
  useCasesTitle: string;
  useCases: UseCaseCard[];
  comparisonTitle: string;
  comparisonHeaders: [string, string, string, string];
  comparisonRows: ComparisonRow[];
}

export const LOCALIZED_LANDING: Record<SupportedLocale, LocalizedLandingContent> = {
  en: {
    h1: 'Keep Screen On & Prevent Sleep Online — Zero Downloads',
    lead: 'Hold your monitor, laptop, or tablet display illuminated right from your browser using the W3C Screen Wake Lock API—paired with offline ambient soundscapes and a Breathing Pomodoro timer.',
    directAnswerBadge: 'Direct Answer • W3C Screen Wake Lock',
    directAnswerHtml:
      '<strong>How to keep your screen awake online:</strong> Tap <em>Keep Screen Awake</em> above (or press <kbd>Space</kbd>). Your browser asks Windows, macOS, ChromeOS, iOS, or Android to keep the display powered while this tab stays visible—requiring zero installations, zero admin rights, and zero streaming video bandwidth.',
    useCasesTitle: 'Built for Focus, Work Laptops & Developer Workflows',
    useCases: [
      {
        title: 'Locked Work Laptops (No Admin)',
        bodyHtml:
          'Enterprise Group Policy often locks display timeouts and blocks <code>.exe</code> tools. NoSleep runs inside Chrome, Edge, Safari, or Firefox without installs. See <a href="/for/work-laptops/">Work Laptops guide</a>.',
      },
      {
        title: 'Developers & AI Coding Agents',
        bodyHtml:
          'Prevent macOS App Nap and Windows Modern Standby from dropping WebSockets during Claude Code, Cursor, or long builds. Explore <a href="/for/ai-agents/">AI Agents</a> and <a href="/for/developers/">Developers</a>.',
      },
      {
        title: 'Deep Focus & Breathing Breaks',
        bodyHtml:
          'Pair awake sessions with offline brown noise, gentle rain, or our <a href="/focus/pomodoro/">Breathing Pomodoro timer</a> with 4-7-8 break restoration.',
      },
    ],
    comparisonTitle: 'NoSleep vs. 10-Hour Looping Videos & Native Apps',
    comparisonHeaders: ['Method', 'Admin Permissions', 'CPU & Bandwidth', 'Privacy & Safety'],
    comparisonRows: [
      {
        method: 'NoSleep Online',
        adminRights: 'Zero required',
        cpuBattery: '0 MB stream; lightweight Canvas',
        privacy: '100% browser sandbox; auto-restores sleep on close',
      },
      {
        method: '10-Hr YouTube Video',
        adminRights: 'None',
        cpuBattery: '500MB–2GB stream + heavy decode',
        privacy: 'Frequent loud ads & video tracking',
      },
      {
        method: 'Caffeine / Mouse Jiggler',
        adminRights: 'Often blocked by corporate IT',
        cpuBattery: 'Background OS daemon',
        privacy: 'May violate enterprise MDM / EDR policy',
      },
    ],
  },

  pt: {
    h1: 'Manter Tela Ligada Online — Impedir Bloqueio Sem Instalar Programas',
    lead: 'Evite que a tela do seu computador, notebook da empresa, iPad ou celular desligue ou bloqueie automaticamente usando apenas o navegador, com sons ambientes offline e timer Pomodoro.',
    directAnswerBadge: 'Resposta Direta • Screen Wake Lock API',
    directAnswerHtml:
      '<strong>Como manter a tela sempre ativa sem baixar nada:</strong> Clique em <em>Manter Tela Ligada</em> acima (ou pressione <kbd>Espaço</kbd>). O navegador usa a API nativa W3C Screen Wake Lock para impedir que Windows, macOS, Android ou iOS apaguem o monitor enquanto esta aba estiver visível.',
    useCasesTitle: 'Casos de Uso Reais: Trabalho, Estudo & Sem Permissão de TI',
    useCases: [
      {
        title: 'Notebooks Corporativos Travados',
        bodyHtml:
          'Empresas frequentemente bloqueiam o tempo de tela pelo painel do Windows e proíbem arquivos <code>.exe</code>. O NoSleep roda 100% no navegador sem senha de administrador. Veja <a href="/for/work-laptops/">guia corporativo</a>.',
      },
      {
        title: 'Status Ativo, Reuniões & Dashboards',
        bodyHtml:
          'Ideal para acompanhar painéis ao vivo (Grafana, planilhas), apresentações e manter a sessão ativa sem mouse jiggler físico. Confira também <a href="/keep-screen-on/">Keep Screen On</a>.',
      },
      {
        title: 'Pomodoro, Receitas & Leituras',
        bodyHtml:
          'Mantenha receitas ou partituras visíveis no celular/tablet, ou estude com ruído marrom e nosso <a href="/focus/pomodoro/">Pomodoro com respiração 4-7-8</a>.',
      },
    ],
    comparisonTitle: 'Por Que o NoSleep Supera Vídeos de 10 Horas e Aplicativos',
    comparisonHeaders: ['Solução', 'Permissão de Admin', 'Bateria e Dados', 'Privacidade'],
    comparisonRows: [
      {
        method: 'NoSleep Online',
        adminRights: 'Nenhuma (roda na aba)',
        cpuBattery: '0 MB de vídeo; consumo mínimo',
        privacy: 'Seguro em rede corporativa; restaura o bloqueio ao fechar',
      },
      {
        method: 'Vídeo 10h no YouTube',
        adminRights: 'Nenhuma',
        cpuBattery: '500MB–2GB + alto aquecimento',
        privacy: 'Interrupções com anúncios altos',
      },
      {
        method: 'Mouse Jiggler / Caffeine',
        adminRights: 'Bloqueado por TI / antivírus',
        cpuBattery: 'Processo em segundo plano',
        privacy: 'Pode violar políticas de segurança MDM',
      },
    ],
  },

  zh: {
    h1: '保持屏幕常亮 & 在线防止电脑熄屏休眠（免安装免费工具）',
    lead: '无需下载任何客户端或修改系统设置，直接通过现代浏览器原生 Screen Wake Lock API 防止 Windows、Mac、iPad 或手机自动锁屏，并内置离线白噪音与呼吸番茄钟。',
    directAnswerBadge: '核心方案 • W3C 浏览器唤醒锁',
    directAnswerHtml:
      '<strong>如何免安装让电脑或手机屏幕一直亮着：</strong>点击上方「保持屏幕常亮」（或按 <kbd>空格键</kbd>）。浏览器会向系统申请屏幕唤醒锁，只要标签页保持可见，显示器就不会变暗或锁屏，关闭标签页即自动恢复系统原有休眠策略。',
    useCasesTitle: '适用场景：企业办公、AI 编程与专注学习',
    useCases: [
      {
        title: '无管理员权限的办公电脑',
        bodyHtml:
          '公司电脑常通过组策略锁死 3–5 分钟自动锁屏，且禁止运行 <code>.exe</code> 防休眠软件。NoSleep 纯网页运行在浏览器沙盒内，安全免安装。查看 <a href="/for/work-laptops/">办公防休眠方案</a>。',
      },
      {
        title: '防止 Claude / Cursor / 编译断连',
        bodyHtml:
          '避免 macOS App Nap 或 Windows 睡眠挂起后台任务与 WebSocket 长连接，保障长时间构建与 AI Agent 持续运行。参考 <a href="/for/ai-agents/">AI Agents 指南</a>。',
      },
      {
        title: '看菜谱、乐谱与番茄钟自习',
        bodyHtml:
          '做饭看菜谱或使用平板阅读时免去频繁解锁屏幕；学习时可搭配棕色噪音及 <a href="/focus/pomodoro/">4-7-8 呼吸番茄钟</a>。',
      },
    ],
    comparisonTitle: 'NoSleep 与 10 小时黑屏视频、本地软件对比',
    comparisonHeaders: ['方案对比', '管理员权限', '电量与流量消耗', '安全与隐私'],
    comparisonRows: [
      {
        method: 'NoSleep 网页版',
        adminRights: '无需安装，零权限',
        cpuBattery: '0 MB 视频流；极低 CPU 占用',
        privacy: '纯前端沙盒运行；关闭页面自动恢复锁屏',
      },
      {
        method: 'YouTube/B站 10小时视频',
        adminRights: '不需要',
        cpuBattery: '持续消耗数 GB 流量与 GPU 解码',
        privacy: '容易被广告声或平台限制打断',
      },
      {
        method: '鼠标抖动器 / Caffeine',
        adminRights: '常被企业 IT 或安全软件拦截',
        cpuBattery: '需驻留后台进程或外接硬件',
        privacy: '可能触发企业端点安全告警',
      },
    ],
  },

  ko: {
    h1: '화면 꺼짐 방지 & 모니터 절전 해제 온라인 도구 (무설치)',
    lead: '별도의 프로그램 설치나 관리자 권한 없이 웹 브라우저만으로 Windows, macOS, iPad, 스마트폰의 화면 꺼짐·절전 모드·자동 잠금을 방지하세요. 빗소리, 브라운 노이즈, 4-7-8 호흡 뽀모도로 타이머까지 한 번에 제공합니다.',
    directAnswerBadge: '핵심 답변 • W3C Screen Wake Lock API',
    directAnswerHtml:
      '<strong>설치 없이 화면을 계속 켜 두는 가장 빠른 방법:</strong> 위 카드의 <em>화면 꺼짐 방지 켜기</em> 버튼을 누르거나 <kbd>Space</kbd> 키를 누르세요. 브라우저가 운영체제에 화면 활성 상태를 요청하여 이 탭이 보이는 동안 절전과 잠금을 막아주며, 탭을 닫으면 원래 절전 설정으로 안전하게 복원됩니다.',
    useCasesTitle: '업무용 노트북, 개발자 작업 및 집중 공부를 위한 활용법',
    useCases: [
      {
        title: '관리자 권한 없는 회사 PC',
        bodyHtml:
          '사내 보안 정책(GPO/MDM)으로 절전 설정 변경이나 <code>.exe</code> 마우스 지글러 설치가 막혀 있어도 Chrome·Edge·Safari 안에서 바로 동작합니다. <a href="/for/work-laptops/">업무용 노트북 가이드</a>를 확인해 보세요.',
      },
      {
        title: 'AI 에이전트·빌드·대시보드 유지',
        bodyHtml:
          'macOS App Nap이나 Windows 절전으로 인한 빌드·터미널·웹소켓 끊김을 예방하고 Grafana 모니터링 화면을 계속 띄워 둘 수 있습니다. <a href="/for/ai-agents/">AI 에이전트용 안내</a>도 참고하세요.',
      },
      {
        title: '뽀모도로 공부 · 요리 레시피 · 악보',
        bodyHtml:
          '태블릿으로 악보나 레시피를 볼 때 화면이 어두워지지 않게 유지하거나, <a href="/focus/pomodoro/">호흡 뽀모도로 타이머</a> 및 브라운 노이즈와 함께 깊게 집중할 수 있습니다.',
      },
    ],
    comparisonTitle: 'NoSleep vs 10시간 유튜브 검은 화면 · 설치형 앱 비교',
    comparisonHeaders: ['방식', '설치 / 관리자 권한', 'CPU · 배터리 · 데이터', '보안 및 편의성'],
    comparisonRows: [
      {
        method: 'NoSleep 웹 도구',
        adminRights: '필요 없음 (브라우저 내 실행)',
        cpuBattery: '영상 스트리밍 0 MB · 초저전력 Canvas',
        privacy: '사내 보안 안전 · 탭을 닫으면 자동 잠금 복원',
      },
      {
        method: '유튜브 10시간 영상',
        adminRights: '불필요',
        cpuBattery: '수백 MB~수 GB 데이터 + 높은 발열·배터리 소모',
        privacy: '중간 광고 소리로 집중 방해',
      },
      {
        method: 'Caffeine / 마우스 지글러',
        adminRights: '사내 IT·백신 차단 빈번',
        cpuBattery: '백그라운드 상주 프로그램 필요',
        privacy: '보안 감사 정책 위반 소지',
      },
    ],
  },

  es: {
    h1: 'Mantener Pantalla Encendida Online — Evitar Reposo Sin Programas',
    lead: 'Impida que su monitor, portátil corporativo, tablet o móvil entre en suspensión o se bloquee automáticamente directamente desde el navegador, con sonidos relajantes offline y temporizador Pomodoro.',
    directAnswerBadge: 'Respuesta Directa • API Screen Wake Lock',
    directAnswerHtml:
      '<strong>Cómo evitar que se apague la pantalla sin instalar software:</strong> Pulse <em>Mantener Pantalla Activa</em> arriba (o la tecla <kbd>Espacio</kbd>). El navegador solicita un bloqueo de pantalla W3C al sistema operativo mientras la pestaña siga visible, sin descargas ni permisos de administrador.',
    useCasesTitle: 'Ideal para Portátiles de Empresa, Desarrollo y Estudio',
    useCases: [
      {
        title: 'Portátiles de Trabajo Bloqueados',
        bodyHtml:
          'Muchas políticas corporativas impiden cambiar la energía o instalar ejecutables <code>.exe</code>. NoSleep opera 100% dentro de Chrome, Edge o Safari sin privilegios. Ver guía <a href="/for/work-laptops/">Work Laptops</a>.',
      },
      {
        title: 'Compilaciones, Agentes IA y Paneles',
        bodyHtml:
          'Evite cortes de conexión en sesiones largas de programación o cuadros de mando en pantalla secundaria. Explore <a href="/for/developers/">Developers</a> y <a href="/prevent-screen-sleep/">Prevent Screen Sleep</a>.',
      },
      {
        title: 'Pomodoro, Recetas y Lectura',
        bodyHtml:
          'Mantenga partituras o recetas visibles sin tocar la pantalla, o combine ruido marrón con nuestro <a href="/focus/pomodoro/">temporizador Pomodoro con respiración 4-7-8</a>.',
      },
    ],
    comparisonTitle: 'Comparativa: NoSleep vs. Vídeos de 10 Horas y Apps Nativas',
    comparisonHeaders: ['Solución', 'Permisos Admin', 'Consumo CPU y Datos', 'Seguridad'],
    comparisonRows: [
      {
        method: 'NoSleep Online',
        adminRights: 'Cero permisos',
        cpuBattery: '0 MB de vídeo; consumo mínimo',
        privacy: 'Seguro en red corporativa; restaura reposo al cerrar',
      },
      {
        method: 'Vídeo 10h en YouTube',
        adminRights: 'No requiere',
        cpuBattery: '500MB–2GB y decodificación continua',
        privacy: 'Interrupciones frecuentes con anuncios',
      },
      {
        method: 'Caffeine / Mouse Jiggler',
        adminRights: 'Bloqueado por TI',
        cpuBattery: 'Proceso residente en sistema',
        privacy: 'Puede infringir políticas MDM empresariales',
      },
    ],
  },

  de: {
    h1: 'Bildschirm Anlassen Online — Ruhezustand Ohne Software Verhindern',
    lead: 'Halten Sie Ihren Monitor, Firmen-Laptop oder Ihr Tablet direkt im Browser wach – mit der standardisierten W3C Screen Wake Lock API, Offline-Klangwelten und integriertem Atem-Pomodoro-Timer.',
    directAnswerBadge: 'Direkte Antwort • Screen Wake Lock API',
    directAnswerHtml:
      '<strong>So bleibt Ihr Bildschirm ohne Installation aktiv:</strong> Klicken Sie oben auf <em>Bildschirm aktiv halten</em> (oder drücken Sie <kbd>Leertaste</kbd>). Ihr Browser hält Windows, macOS, Linux, iOS oder Android aktiv, solange der Tab sichtbar bleibt – ganz ohne Admin-Rechte oder Downloads.',
    useCasesTitle: 'Gemacht für Firmen-Laptops, Entwickler & Fokus-Phasen',
    useCases: [
      {
        title: 'Firmen-Laptops ohne Admin-Rechte',
        bodyHtml:
          'Unternehmensrichtlinien (GPO/MDM) sperren oft Energieoptionen und verbieten <code>.exe</code>-Tools. NoSleep läuft sicher in der Browser-Sandbox. Siehe <a href="/for/work-laptops/">Work Laptops Guide</a>.',
      },
      {
        title: 'Builds, KI-Agenten & Dashboards',
        bodyHtml:
          'Verhindert, dass macOS App Nap oder Windows Modern Standby lange Builds oder WebSockets unterbrechen. Mehr unter <a href="/for/ai-agents/">AI Agents</a> und <a href="/prevent-screen-sleep/">Prevent Screen Sleep</a>.',
      },
      {
        title: 'Pomodoro, Rezepte & Notenblätter',
        bodyHtml:
          'Ideal für Tablets in der Küche, bei Präsentationen oder beim Lernen mit braunem Rauschen und dem <a href="/focus/pomodoro/">Pomodoro-Timer mit 4-7-8-Atmung</a>.',
      },
    ],
    comparisonTitle: 'NoSleep vs. 10-Stunden-YouTube-Videos & Desktop-Tools',
    comparisonHeaders: ['Methode', 'Admin-Rechte', 'CPU & Datenverbrauch', 'Sicherheit'],
    comparisonRows: [
      {
        method: 'NoSleep Online',
        adminRights: 'Keine nötig',
        cpuBattery: '0 MB Videostream; minimale Last',
        privacy: 'IT-konform in der Sandbox; normaler Lock beim Schließen',
      },
      {
        method: '10h-YouTube-Video',
        adminRights: 'Keine',
        cpuBattery: '500MB–2GB Stream + hoher Akkuverbrauch',
        privacy: 'Störende Werbeunterbrechungen',
      },
      {
        method: 'Caffeine / Mouse Jiggler',
        adminRights: 'Oft von IT blockiert',
        cpuBattery: 'Dauerhafter Hintergrunddienst',
        privacy: 'Kann Sicherheitsrichtlinien verletzen',
      },
    ],
  },

  fr: {
    h1: 'Garder l’Écran Allumé en Ligne — Anti-Veille Sans Logiciel',
    lead: 'Empêchez votre écran d’ordinateur, PC professionnel, iPad ou smartphone de s’éteindre ou de se verrouiller directement dans votre navigateur, avec sons ambiants hors ligne et minuteur Pomodoro.',
    directAnswerBadge: 'Réponse Directe • API Screen Wake Lock',
    directAnswerHtml:
      '<strong>Comment garder l’écran actif sans rien installer :</strong> Cliquez sur <em>Garder l’écran allumé</em> ci-dessus (ou appuyez sur <kbd>Espace</kbd>). Le navigateur maintient l’affichage éveillé sous Windows, macOS, iOS ou Android tant que l’onglet reste visible, sans téléchargement ni droits administrateur.',
    useCasesTitle: 'Conçu pour PC Professionnels, Développeurs & Concentration',
    useCases: [
      {
        title: 'Ordinateurs d’Entreprise Verrouillés',
        bodyHtml:
          'Les stratégies informatiques bloquent souvent les paramètres d’alimentation et les logiciels tiers. NoSleep s’exécute 100% dans le navigateur sans installation. Voir <a href="/for/work-laptops/">Work Laptops</a>.',
      },
      {
        title: 'Compilations, Agents IA & Tableaux',
        bodyHtml:
          'Évitez les coupures réseau liées à la mise en veille lors de longs scripts ou sur vos tableaux de bord. Consultez <a href="/for/developers/">Developers</a> et <a href="/keep-screen-on/">Keep Screen On</a>.',
      },
      {
        title: 'Pomodoro, Recettes & Partitions',
        bodyHtml:
          'Gardez vos recettes ou partitions lisibles sans toucher l’écran, ou combinez bruit brun et <a href="/focus/pomodoro/">minuteur Pomodoro avec respiration 4-7-8</a>.',
      },
    ],
    comparisonTitle: 'NoSleep face aux Vidéos YouTube 10h et Outils Natifs',
    comparisonHeaders: ['Solution', 'Droits Admin', 'CPU & Bande Passante', 'Sécurité'],
    comparisonRows: [
      {
        method: 'NoSleep en Ligne',
        adminRights: 'Aucun droit requis',
        cpuBattery: '0 Mo vidéo ; empreinte minimale',
        privacy: 'Bac à sable navigateur ; veille rétablie à la fermeture',
      },
      {
        method: 'Vidéo YouTube 10h',
        adminRights: 'Aucun',
        cpuBattery: '500 Mo–2 Go + forte chauffe CPU',
        privacy: 'Publicités sonores imprévues',
      },
      {
        method: 'Caffeine / Mouse Jiggler',
        adminRights: 'Souvent bloqué par la DSI',
        cpuBattery: 'Processus système continu',
        privacy: 'Risque d’alerte MDM / sécurité',
      },
    ],
  },

  ja: {
    h1: '画面のスリープ防止・常時点灯ツール（インストール不要・無料）',
    lead: '専用ソフトのインストールや管理者権限なしで、ブラウザだけでWindows・Mac・iPad・スマホの画面消灯や自動ロックを防ぎます。雨音やブラウンノイズ、4-7-8呼吸ポモドーロタイマーも内蔵。',
    directAnswerBadge: '結論 • W3C Screen Wake Lock API',
    directAnswerHtml:
      '<strong>インストール不要で画面を点けたままにする方法：</strong>上の「画面スリープ防止をON」ボタンを押すか <kbd>Space</kbd> キーを押すだけです。このタブが表示されている間、OSの省電力スリープと画面ロックを停止し、タブを閉じると自動で通常設定に戻ります。',
    useCasesTitle: '社内PC・開発作業・集中学習に最適化',
    useCases: [
      {
        title: '管理者権限のない社内・法人PC',
        bodyHtml:
          '企業のグループポリシーで電源設定変更や <code>.exe</code> ツールの導入が制限されていても、ブラウザ内で完結するため安全に利用できます。<a href="/for/work-laptops/">社内PCガイド</a>もご覧ください。',
      },
      {
        title: 'AIエージェント・長時間ビルド対策',
        bodyHtml:
          'macOSのApp NapやWindowsのモダンスタンバイによるWebSocket切断や処理停止を防止します。<a href="/for/ai-agents/">AIエージェント向け解説</a>を参照してください。',
      },
      {
        title: 'ポモドーロ集中・レシピ・楽譜閲覧',
        bodyHtml:
          'キッチンでのレシピ確認や楽器演奏中の画面消灯を防ぎ、集中作業にはブラウンノイズや <a href="/focus/pomodoro/">呼吸ポモドーロタイマー</a> を活用できます。',
      },
    ],
    comparisonTitle: 'NoSleep と 10時間動画・常駐ソフトの比較',
    comparisonHeaders: ['手段', '管理者権限', 'バッテリー・通信量', 'セキュリティ'],
    comparisonRows: [
      {
        method: 'NoSleep (ブラウザ)',
        adminRights: '不要（インストールなし）',
        cpuBattery: '動画通信 0 MB・超軽量Canvas描画',
        privacy: '社内ネットワーク安全・タブを閉じれば自動ロック復帰',
      },
      {
        method: 'YouTube 10時間動画',
        adminRights: '不要',
        cpuBattery: '数GBのデータ通信と高い動画デコード負荷',
        privacy: '広告音声による中断リスク',
      },
      {
        method: 'Caffeine / マウスジグラー',
        adminRights: '情シス・セキュリティで制限されやすい',
        cpuBattery: '常駐プロセスが必要',
        privacy: '社内規定に抵触する可能性',
      },
    ],
  },
};
