import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import {
  Calendar,
  Clock,
  Users,
  TrendingUp,
  ArrowRight,
  MapPin,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import type { Event, Room } from "@shared/schema";
import {
  getCategoryLabel,
  getCategoryColor,
  getStatusColor,
  getStatusLabel,
  formatDate,
  formatTime,
  daysUntil,
} from "@/lib/constants";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery<{
    total: number;
    pending: number;
    approved: number;
    thisMonth: number;
    categories: Record<string, number>;
  }>({
    queryKey: ["/api/events/stats"],
  });

  const { data: upcomingEvents, isLoading: eventsLoading } = useQuery<Event[]>({
    queryKey: ["/api/events/upcoming"],
  });

  const { data: allEvents } = useQuery<Event[]>({
    queryKey: ["/api/events"],
  });

  const { data: rooms } = useQuery<Room[]>({
    queryKey: ["/api/rooms"],
  });

  const getRoomName = (roomId: number | null) => {
    if (!roomId || !rooms) return "Nie przypisano";
    return rooms.find((r) => r.id === roomId)?.name ?? "Nieznana sala";
  };

  const pendingEvents = allEvents?.filter((e) => e.status === "pending") ?? [];

  return (
    <div className="p-6 space-y-6 overflow-y-auto h-full" data-testid="page-dashboard">
      <div>
        <h1 className="text-xl font-semibold" data-testid="text-page-title">
          Dashboard
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Przegląd wydarzeń w Collegium Da Vinci
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card data-testid="card-stat-total">
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-1">
              <div>
                <p className="text-sm text-muted-foreground">Wszystkie wydarzenia</p>
                {statsLoading ? (
                  <Skeleton className="h-7 w-12 mt-1" />
                ) : (
                  <p className="text-2xl font-bold mt-1">{stats?.total ?? 0}</p>
                )}
              </div>
              <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-stat-approved">
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-1">
              <div>
                <p className="text-sm text-muted-foreground">Zatwierdzone</p>
                {statsLoading ? (
                  <Skeleton className="h-7 w-12 mt-1" />
                ) : (
                  <p className="text-2xl font-bold mt-1">{stats?.approved ?? 0}</p>
                )}
              </div>
              <div className="w-10 h-10 rounded-md bg-green-500/10 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-stat-pending">
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-1">
              <div>
                <p className="text-sm text-muted-foreground">Oczekujące</p>
                {statsLoading ? (
                  <Skeleton className="h-7 w-12 mt-1" />
                ) : (
                  <p className="text-2xl font-bold mt-1">{stats?.pending ?? 0}</p>
                )}
              </div>
              <div className="w-10 h-10 rounded-md bg-amber-500/10 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-stat-month">
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-1">
              <div>
                <p className="text-sm text-muted-foreground">Ten miesiąc</p>
                {statsLoading ? (
                  <Skeleton className="h-7 w-12 mt-1" />
                ) : (
                  <p className="text-2xl font-bold mt-1">{stats?.thisMonth ?? 0}</p>
                )}
              </div>
              <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                <TrendingUp className="w-5 h-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming Events */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Nadchodzące wydarzenia</h2>
            <Link href="/events" className="text-sm text-primary flex items-center gap-1" data-testid="link-all-events">
              Wszystkie <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {eventsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <Skeleton className="h-5 w-3/4 mb-2" />
                    <Skeleton className="h-4 w-1/2" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : upcomingEvents && upcomingEvents.length > 0 ? (
            <div className="space-y-3">
              {upcomingEvents.slice(0, 5).map((event) => {
                const days = daysUntil(event.startDate);
                return (
                  <Link key={event.id} href={`/events/${event.id}`}>
                    <Card className="hover-elevate cursor-pointer transition-all" data-testid={`card-event-${event.id}`}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-medium text-sm truncate">{event.title}</h3>
                              <Badge variant="secondary" className={`text-[11px] ${getCategoryColor(event.category)}`}>
                                {getCategoryLabel(event.category)}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5" />
                                {formatDate(event.startDate)}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                {formatTime(event.startDate)} - {formatTime(event.endDate)}
                              </span>
                              <span className="flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5" />
                                {getRoomName(event.roomId)}
                              </span>
                              <span className="flex items-center gap-1">
                                <Users className="w-3.5 h-3.5" />
                                {event.expectedAttendees}
                              </span>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span className={`text-xs font-medium ${days <= 3 ? "text-red-500" : days <= 7 ? "text-amber-500" : "text-muted-foreground"}`}>
                              {days === 0 ? "Dziś" : days === 1 ? "Jutro" : `za ${days} dni`}
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                <Calendar className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
                <p className="text-sm text-muted-foreground">Brak nadchodzących wydarzeń</p>
                <Link href="/new-event" className="text-sm text-primary mt-2 inline-block">
                  Złóż wniosek o wydarzenie
                </Link>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar: Pending + Categories */}
        <div className="space-y-6">
          {/* Pending approvals */}
          {pendingEvents.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-base font-semibold">Oczekujące na zatwierdzenie</h2>
              {pendingEvents.slice(0, 3).map((event) => (
                <Link key={event.id} href={`/events/${event.id}`}>
                  <Card className="hover-elevate cursor-pointer" data-testid={`card-pending-${event.id}`}>
                    <CardContent className="p-3">
                      <h4 className="text-sm font-medium truncate">{event.title}</h4>
                      <p className="text-xs text-muted-foreground mt-1">
                        {event.organizer} &middot; {formatDate(event.startDate)}
                      </p>
                      <Badge variant="secondary" className={`mt-2 text-[11px] ${getStatusColor("pending")}`}>
                        {getStatusLabel("pending")}
                      </Badge>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}

          {/* Category breakdown */}
          <div className="space-y-3">
            <h2 className="text-base font-semibold">Kategorie</h2>
            <Card>
              <CardContent className="p-4 space-y-2.5">
                {stats &&
                  Object.entries(stats.categories)
                    .sort(([, a], [, b]) => b - a)
                    .map(([cat, count]) => (
                      <div key={cat} className="flex items-center justify-between">
                        <span className="text-sm">{getCategoryLabel(cat)}</span>
                        <Badge variant="secondary" className="text-xs">{count}</Badge>
                      </div>
                    ))}
                {!stats && (
                  <div className="space-y-2">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-5 w-full" />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Quick action */}
          <Link href="/new-event">
            <Card className="hover-elevate cursor-pointer bg-primary text-primary-foreground" data-testid="card-quick-add">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-md bg-white/15 flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-medium text-sm">Złóż wniosek</p>
                  <p className="text-xs opacity-80">Zaplanuj nowe wydarzenie</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </div>
  );
}
