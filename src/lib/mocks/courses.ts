import type { Curso } from '@/types'

interface CursoInput {
  codigo_matriz: string
  duracao_meses: number
  id: string
  limite_maximo_meses: number
  nome: string
}

const rawCursos: CursoInput[] = [
  {
    codigo_matriz: '001',
    duracao_meses: 36,
    id: '1',
    limite_maximo_meses: 72,
    nome: 'Técnico em Informática',
  },
  {
    codigo_matriz: '002',
    duracao_meses: 36,
    id: '2',
    limite_maximo_meses: 72,
    nome: 'Curso Superior de Tecnologia em Análise e Desenvolvimento de Sistemas - Tecnologia',
  },
  {
    codigo_matriz: '003',
    duracao_meses: 48,
    id: '3',
    limite_maximo_meses: 96,
    nome: 'Licenciatura em Matemática',
  },
  {
    codigo_matriz: '004',
    duracao_meses: 48,
    id: '4',
    limite_maximo_meses: 96,
    nome: 'Bacharelado em Administração',
  },
  {
    codigo_matriz: '005',
    duracao_meses: 36,
    id: '5',
    limite_maximo_meses: 72,
    nome: 'Técnico em Agropecuária',
  },
  {
    codigo_matriz: '006',
    duracao_meses: 48,
    id: '6',
    limite_maximo_meses: 96,
    nome: 'Engenharia de Software',
  },
]

export const cursos: Curso[] = rawCursos
