import type { Curso } from '@/types'

interface CursoInput {
  duracao_meses: number
  id: string
  limite_maximo_meses: number
  nome: string
}

const rawCursos: CursoInput[] = [
  {
    duracao_meses: 36,
    id: '1',
    limite_maximo_meses: 72,
    nome: 'Técnico em Informática',
  },
  {
    duracao_meses: 36,
    id: '2',
    limite_maximo_meses: 72,
    nome: 'TADS',
  },
  {
    duracao_meses: 48,
    id: '3',
    limite_maximo_meses: 96,
    nome: 'Licenciatura em Matemática',
  },
  {
    duracao_meses: 48,
    id: '4',
    limite_maximo_meses: 96,
    nome: 'Bacharelado em Administração',
  },
  {
    duracao_meses: 36,
    id: '5',
    limite_maximo_meses: 72,
    nome: 'Técnico em Agropecuária',
  },
]

export const cursos: Curso[] = rawCursos
