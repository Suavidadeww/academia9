import {
  BookOpen,
  BookOpenText,
  ClipboardCheck,
  FileUp,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  LibraryBig,
  LineChart,
  MessagesSquare,
  NotebookPen,
  Settings,
  Sparkles,
  Trash2,
  type LucideIcon,
} from "lucide-react";

/**
 * Registro central de navegação: as 14 páginas previstas para a plataforma.
 * `availableFrom` indica a parte do plano em que a página foi/será
 * implementada de fato (mapa detalhado em docs/ROADMAP.md).
 */
export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  description: string;
  availableFrom: number;
}

/**
 * Ids com página real já implementada. Usado por routes.tsx (escolha da
 * página) e por AppLayout (supressão do selo "P<n>" do menu).
 */
export const PAGINAS_IMPLEMENTADAS = new Set<string>([
  "dashboard",
  "cursos",
  "biblioteca",
  "importar",
  "leitor",
  "anotacoes",
  "exercicios",
  "professor",
]);

export const NAV_ITEMS: NavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
    description: "Visão geral do progresso e da fundação do projeto.",
    availableFrom: 1,
  },
  {
    id: "cursos",
    label: "Meus cursos",
    path: "/cursos",
    icon: BookOpen,
    description:
      "Cursos gerados por IA ou criados manualmente, organizados em módulos e aulas.",
    availableFrom: 4,
  },
  {
    id: "biblioteca",
    label: "Biblioteca",
    path: "/biblioteca",
    icon: LibraryBig,
    description: "Materiais importados e conteúdos de apoio em um só lugar.",
    availableFrom: 4,
  },
  {
    id: "gerar-curso",
    label: "Gerar curso com IA",
    path: "/gerar-curso",
    icon: Sparkles,
    description: "Criação de cursos completos a partir de um tema, com apoio da IA.",
    availableFrom: 11,
  },
  {
    id: "importar",
    label: "Importar materiais",
    path: "/importar",
    icon: FileUp,
    description: "Upload de PDF, DOCX, TXT e Markdown para estudo.",
    availableFrom: 4,
  },
  {
    id: "leitor",
    label: "Leitor de aulas",
    path: "/leitor",
    icon: BookOpenText,
    description: "Leitura focada das aulas, totalmente baseada em texto.",
    availableFrom: 5,
  },
  {
    id: "anotacoes",
    label: "Anotações",
    path: "/anotacoes",
    icon: NotebookPen,
    description: "Anotações pessoais vinculadas às aulas e aos cursos.",
    availableFrom: 5,
  },
  {
    id: "exercicios",
    label: "Exercícios e avaliações",
    path: "/exercicios",
    icon: ClipboardCheck,
    description: "Exercícios e avaliações para fixar o conteúdo estudado.",
    availableFrom: 6,
  },
  {
    id: "professor",
    label: "Professor particular IA",
    path: "/professor",
    icon: GraduationCap,
    description: "Professor particular com IA para tirar dúvidas a qualquer momento.",
    availableFrom: 7,
  },
  {
    id: "entrevistas",
    label: "Simulador de entrevistas",
    path: "/entrevistas",
    icon: MessagesSquare,
    description: "Simulação de entrevistas para vagas de liderança.",
    availableFrom: 8,
  },
  {
    id: "desempenho",
    label: "Meu desempenho",
    path: "/desempenho",
    icon: LineChart,
    description: "Métricas de estudo, evolução e histórico de aprendizagem.",
    availableFrom: 9,
  },
  {
    id: "configuracoes",
    label: "Configurações",
    path: "/configuracoes",
    icon: Settings,
    description: "Preferências da conta e do aplicativo.",
    availableFrom: 10,
  },
  {
    id: "integracoes",
    label: "Integrações de IA",
    path: "/integracoes",
    icon: KeyRound,
    description:
      "Configuração das chaves Gemini e Groq, armazenadas de forma criptografada.",
    availableFrom: 10,
  },
  {
    id: "lixeira",
    label: "Lixeira",
    path: "/lixeira",
    icon: Trash2,
    description: "Conteúdos excluídos com possibilidade de restauração.",
    availableFrom: 10,
  },
];
