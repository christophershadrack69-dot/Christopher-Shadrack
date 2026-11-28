import type { Task } from '../types';

function escapeCsvCell(value: string | number): string {
  const raw = String(value ?? '');
  // Neutralize spreadsheet formula injection while preserving plain numbers
  const safe =
    typeof value === 'string' && /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function downloadTasksCsv(
  tasks: Task[],
  businessName?: string | null
): number {
  const headers = [
    'Task Title',
    'Business',
    'Status',
    'Priority',
    'Category',
    'Milestone',
    'Due Date',
    'Estimated Hours',
    'Logged Hours',
    'Deliverable URL',
    'Client Feedback',
  ];

  const rows = tasks.map((task) => [
    escapeCsvCell(task.title),
    escapeCsvCell(task.businessName),
    escapeCsvCell(task.status),
    escapeCsvCell(task.priority),
    escapeCsvCell(task.category || ''),
    escapeCsvCell(task.milestoneTitle || ''),
    escapeCsvCell(task.dueDate || ''),
    escapeCsvCell(task.estimatedHours ?? 0),
    escapeCsvCell(task.loggedHours ?? 0),
    escapeCsvCell(task.deliverableUrl || ''),
    escapeCsvCell(task.clientFeedback || ''),
  ]);

  const csvContent = [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join(
    '\r\n'
  );

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const slug = (businessName || 'all-businesses')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'tasks';
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `${slug}-tasks-${dateStamp}.csv`;

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return tasks.length;
}
