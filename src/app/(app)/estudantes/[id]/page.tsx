import { StudentProfileContent } from './student-profile-content'

export default async function EstudanteProfilePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return <StudentProfileContent id={id} />
}
