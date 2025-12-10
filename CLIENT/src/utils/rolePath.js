export default function rolePath(role) {
  if (!role) return '';
  const map = {
    Coordinator: 'coordinator',
    Student: 'student',
    Supervisor: 'supervisor',
    BoardMember: 'board',
    External: 'external',
  };
  return map[role] || role.toLowerCase();
}
