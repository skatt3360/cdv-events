export const EVENT_CATEGORIES = [
  { value: "academic", label: "Akademickie", color: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300" },
  { value: "cultural", label: "Kulturalne", color: "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300" },
  { value: "sport", label: "Sportowe", color: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300" },
  { value: "workshop", label: "Warsztaty", color: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300" },
  { value: "conference", label: "Konferencje", color: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/40 dark:text-cyan-300" },
  { value: "social", label: "Społeczne", color: "bg-pink-100 text-pink-800 dark:bg-pink-900/40 dark:text-pink-300" },
  { value: "other", label: "Inne", color: "bg-gray-100 text-gray-800 dark:bg-gray-900/40 dark:text-gray-300" },
] as const;

export const EVENT_STATUSES = [
  { value: "pending", label: "Oczekujący", color: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300" },
  { value: "approved", label: "Zatwierdzony", color: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300" },
  { value: "rejected", label: "Odrzucony", color: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300" },
  { value: "completed", label: "Zakończony", color: "bg-gray-100 text-gray-800 dark:bg-gray-900/40 dark:text-gray-300" },
  { value: "cancelled", label: "Anulowany", color: "bg-gray-100 text-gray-500 dark:bg-gray-900/40 dark:text-gray-400" },
] as const;

export const ROOM_TYPES = [
  { value: "lecture_hall", label: "Sala wykładowa" },
  { value: "lab", label: "Laboratorium" },
  { value: "conference", label: "Sala konferencyjna" },
  { value: "auditorium", label: "Aula" },
  { value: "outdoor", label: "Teren zewnętrzny" },
] as const;

export const EQUIPMENT_CATEGORIES = [
  { value: "audio", label: "Audio" },
  { value: "video", label: "Wideo" },
  { value: "lighting", label: "Oświetlenie" },
  { value: "furniture", label: "Meble" },
  { value: "other", label: "Inne" },
] as const;

export function getCategoryLabel(value: string) {
  return EVENT_CATEGORIES.find(c => c.value === value)?.label ?? value;
}

export function getCategoryColor(value: string) {
  return EVENT_CATEGORIES.find(c => c.value === value)?.color ?? "";
}

export function getStatusLabel(value: string) {
  return EVENT_STATUSES.find(s => s.value === value)?.label ?? value;
}

export function getStatusColor(value: string) {
  return EVENT_STATUSES.find(s => s.value === value)?.color ?? "";
}

export function getRoomTypeLabel(value: string) {
  return ROOM_TYPES.find(t => t.value === value)?.label ?? value;
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("pl-PL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatDateTime(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("pl-PL", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString("pl-PL", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function daysUntil(dateStr: string): number {
  const now = new Date();
  const target = new Date(dateStr);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}
