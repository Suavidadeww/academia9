/**
 * Plano de desenvolvimento em 12 partes (resumo usado no Dashboard).
 * Detalhamento completo com escopo e critérios em docs/ROADMAP.md.
 */
export type RoadmapStatus = "concluida" | "planejada";

export interface RoadmapPart {
  numero: number;
  titulo: string;
  resumo: string;
  status: RoadmapStatus;
}

export const ROADMAP: RoadmapPart[] = [
  {
    numero: 1,
    titulo: "Fundação: arquitetura, identidade visual e infraestrutura",
    resumo:
      "React + Vite + TypeScript + Tailwind, estrutura de pastas, Functions, cliente Supabase, PWA base e documentação.",
    status: "concluida",
  },
  {
    numero: 2,
    titulo: "Banco de dados Supabase",
    resumo:
      "Schema completo, migrations, políticas RLS e cadastro das categorias profissionais.",
    status: "concluida",
  },
  {
    numero: 3,
    titulo: "Autenticação e controle de acesso",
    resumo:
      "Cadastro e login com Supabase Auth, rotas protegidas e contexto de sessão.",
    status: "concluida",
  },
  {
    numero: 4,
    titulo: "Cursos, biblioteca e importação",
    resumo:
      "CRUD de cursos, módulos e aulas; importação de PDF, DOCX, TXT e Markdown.",
    status: "concluida",
  },
  {
    numero: 5,
    titulo: "Leitor de aulas e anotações",
    resumo:
      "Leitor tipográfico de conteúdo escrito e anotações vinculadas às aulas.",
    status: "concluida",
  },
  {
    numero: 6,
    titulo: "Exercícios, avaliações e progresso",
    resumo:
      "Atividades por aula, correção e acompanhamento do progresso de estudo.",
    status: "planejada",
  },
  {
    numero: 7,
    titulo: "Professor particular com IA",
    resumo:
      "Tutoria conversacional com Gemini/Groq e chaves armazenadas de forma criptografada.",
    status: "planejada",
  },
  {
    numero: 8,
    titulo: "Simulador de entrevistas",
    resumo:
      "Entrevistas práticas por texto para cargos de gerência, supervisão e liderança.",
    status: "planejada",
  },
  {
    numero: 9,
    titulo: "Meu desempenho e histórico",
    resumo:
      "Painel de métricas de aprendizagem e histórico completo de estudos.",
    status: "planejada",
  },
  {
    numero: 10,
    titulo: "Configurações, integrações de IA e lixeira",
    resumo:
      "Gestão das chaves de IA, preferências do aplicativo e restauração de conteúdos.",
    status: "planejada",
  },
  {
    numero: 11,
    titulo: "Geração de cursos com IA e PWA completo",
    resumo:
      "Geração de cursos de ponta a ponta e experiência instalável/offline.",
    status: "planejada",
  },
  {
    numero: 12,
    titulo: "Segurança, testes e publicação final",
    resumo:
      "Auditoria de segurança, cobertura de testes e polimento para uso real.",
    status: "planejada",
  },
];

/** Número de partes já concluídas (derivado — usado em badges e rodapé). */
export const CONCLUDED_PARTS = ROADMAP.filter(
  (part) => part.status === "concluida",
).length;
