import type { Curso } from '@/types'

interface CursoInput {
  campus: string
  coordenacao: string
  duracao_meses: number
  id: string
  limite_maximo_meses: number
  nome: string
  polo: string
}

const rawCursos: CursoInput[] = [
  {
    campus: 'IFMS Campus Naviraí',
    coordenacao: 'Coordenadoria de Informática',
    duracao_meses: 36,
    id: '1',
    limite_maximo_meses: 72,
    nome: 'Técnico em Informática',
    polo: 'Naviraí',
  },
  {
    campus: 'IFMS Campus Naviraí',
    coordenacao: 'Coordenadoria de Informática',
    duracao_meses: 36,
    id: '2',
    limite_maximo_meses: 72,
    nome: 'Tecnologia em Análise e Desenvolvimento de Sistemas',
    polo: 'Naviraí',
  },
  {
    campus: 'IFMS Campus Naviraí',
    coordenacao: 'Coordenadoria de Matemática',
    duracao_meses: 48,
    id: '3',
    limite_maximo_meses: 96,
    nome: 'Licenciatura em Matemática',
    polo: 'Naviraí',
  },
  {
    campus: 'IFMS Campus Naviraí',
    coordenacao: 'Coordenadoria de Gestão e Negócios',
    duracao_meses: 48,
    id: '4',
    limite_maximo_meses: 96,
    nome: 'Bacharelado em Administração',
    polo: 'Naviraí',
  },
  {
    campus: 'IFMS Campus Naviraí',
    coordenacao: 'Coordenadoria de Agropecuária',
    duracao_meses: 36,
    id: '5',
    limite_maximo_meses: 72,
    nome: 'Técnico em Agropecuária',
    polo: 'Naviraí',
  },
]

export const cursos: Curso[] = rawCursos
