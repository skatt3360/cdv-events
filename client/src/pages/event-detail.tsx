import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import {
  Calendar,
  Clock,
  Users,
  MapPin,
  ArrowLeft,
  Mail,
  Package,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  User,
  Building2,
  Info,
} from "lucide-react";
import type { Event, Room, Equipment } from "@shared/schema";
import {
  getCategoryLabel,
  getCategoryColor,
  getStatusLabel,
  getStatusColor,
  formatDateTime,
  formatTime,
  daysUntil,
} from "@/lib/constants";

export default function EventDetail({ id }: { id: string }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: event, isLoading } = useQuery<Event>({
    queryKey: ["/api/events", Number(id)],
    queryFn: () => apiRequest("GET", `/api/events/${id}`).then((r) => r.json()),
  });

  const { data: rooms } = useQuery<Room[]>({
    queryKey: ["/api/rooms"],
  });

  const { data: allEquipment } = useQuery<Equipment[]>({
    queryKey: ["/api/equipment"],
  });

  const statusMutation = useMutation({
    mutationFn: (status: string) =>
      apiRequest("PATCH", `/api/events/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events", Number(id)] });
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      queryClient.invalidateQueries({ queryKey: ["/api/events/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/events/upcoming"] });
      toast({ title: "Status zaktualizowany" });
    },
    onError: () => {
      toast({ title: "Błąd aktualizacji statusu", variant: "destructive" });
    },
  });

  const room = event?.roomId && rooms ? rooms.find((r) => r.id === event.roomId) : null;

  const eventEquipment: { item: Equipment; quantity: number }[] = [];
  if (event?.equipmentIds && allEquipment) {
    try {
      const eqList = JSON.parse(event.equipmentIds) as { id: number; quantity: number }[];
      eqList.forEach((eq) => {
        const item = allEquipment.find((e) => e.id === eq.id);
        if (item) eventEquipment.push({ item, quantity: eq.quantity });
      });
    } catch {}
  }

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="p-6 text-center">
        <h2 className="text-lg font-medium">Wydarzenie nie znalezione</h2>
        <Button variant="secondary" className="mt-4" onClick={() => setLocation("/events")}>
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          Wróć do listy
        </Button>
      </div>
    );
  }

  const days = daysUntil(event.startDate);
  const isPast = days < 0;
  const amenities: string[] = room?.amenities ? JSON.parse(room.amenities) : [];

  return (
    <div className="p-6 space-y-6 overflow-y-auto h-full" data-testid="page-event-detail">
      {/* Back + Header */}
      <div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/events")}
          className="mb-3 -ml-2"
          data-testid="button-back"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Powrót
        </Button>

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-semibold" data-testid="text-event-title">
                {event.title}
              </h1>
              <Badge variant="secondary" className={getCategoryColor(event.category)}>
                {getCategoryLabel(event.category)}
              </Badge>
              <Badge variant="secondary" className={getStatusColor(event.status)}>
                {getStatusLabel(event.status)}
              </Badge>
              {event.priority === "urgent" && (
                <Badge variant="destructive" className="text-[11px]">
                  <AlertTriangle className="w-3 h-3 mr-1" />
                  Pilne
                </Badge>
              )}
              {event.priority === "high" && (
                <Badge variant="secondary" className="text-[11px] bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                  Wysoki priorytet
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-2">{event.description}</p>
          </div>
          {/* Status actions */}
          {event.status === "pending" && (
            <div className="flex gap-2 shrink-0">
              <Button
                size="sm"
                onClick={() => statusMutation.mutate("approved")}
                disabled={statusMutation.isPending}
                data-testid="button-approve"
              >
                <CheckCircle2 className="w-4 h-4 mr-1" />
                Zatwierdź
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => statusMutation.mutate("rejected")}
                disabled={statusMutation.isPending}
                data-testid="button-reject"
              >
                <XCircle className="w-4 h-4 mr-1" />
                Odrzuć
              </Button>
            </div>
          )}
          {event.status === "approved" && !isPast && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => statusMutation.mutate("cancelled")}
              disabled={statusMutation.isPending}
              data-testid="button-cancel"
            >
              Anuluj wydarzenie
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main info */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Szczegóły</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center gap-2.5 text-sm">
                  <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
                  <div>
                    <p className="text-muted-foreground text-xs">Data rozpoczęcia</p>
                    <p className="font-medium">{formatDateTime(event.startDate)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 text-sm">
                  <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
                  <div>
                    <p className="text-muted-foreground text-xs">Data zakończenia</p>
                    <p className="font-medium">{formatDateTime(event.endDate)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 text-sm">
                  <Users className="w-4 h-4 text-muted-foreground shrink-0" />
                  <div>
                    <p className="text-muted-foreground text-xs">Oczekiwana frekwencja</p>
                    <p className="font-medium">{event.expectedAttendees} osób</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 text-sm">
                  <Info className="w-4 h-4 text-muted-foreground shrink-0" />
                  <div>
                    <p className="text-muted-foreground text-xs">Status</p>
                    <p className="font-medium">
                      {isPast ? "Zakończone" : days === 0 ? "Dziś" : `za ${days} dni`}
                    </p>
                  </div>
                </div>
              </div>
              {event.notes && (
                <div className="pt-2 border-t">
                  <p className="text-xs text-muted-foreground mb-1">Uwagi</p>
                  <p className="text-sm">{event.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Equipment */}
          {eventEquipment.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Package className="w-4 h-4" />
                  Zarezerwowany sprzęt
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {eventEquipment.map(({ item, quantity }) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between py-2 px-3 rounded-md bg-muted/50"
                    >
                      <div>
                        <p className="text-sm font-medium">{item.name}</p>
                        {item.description && (
                          <p className="text-xs text-muted-foreground">{item.description}</p>
                        )}
                      </div>
                      <Badge variant="secondary">{quantity} szt.</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Organizer */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Organizator</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <User className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium">{event.organizer}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Mail className="w-3 h-3" />
                    {event.organizerEmail}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Room */}
          {room && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Building2 className="w-4 h-4" />
                  Sala
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-sm font-medium">{room.name}</p>
                <p className="text-xs text-muted-foreground">{room.building}, piętro {room.floor}</p>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Users className="w-3.5 h-3.5" />
                  Pojemność: {room.capacity} osób
                </div>
                {amenities.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {amenities.map((a: string) => (
                      <Badge key={a} variant="secondary" className="text-[11px]">
                        {a}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Meta */}
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">
                Wniosek złożony: {formatDateTime(event.createdAt)}
              </p>
              {event.isPublic && (
                <p className="text-xs text-muted-foreground mt-1">Wydarzenie publiczne</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
