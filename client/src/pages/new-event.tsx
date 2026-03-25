import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import {
  Calendar,
  AlertTriangle,
  Send,
  Package,
  Users,
  Building2,
  Info,
  Minus,
  Plus,
  Shield,
} from "lucide-react";
import type { Room, Equipment } from "@shared/schema";
import { EVENT_CATEGORIES, getRoomTypeLabel } from "@/lib/constants";

interface EquipmentSelection {
  id: number;
  quantity: number;
}

export default function NewEvent() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [organizer, setOrganizer] = useState("");
  const [organizerEmail, setOrganizerEmail] = useState("");
  const [category, setCategory] = useState("");
  const [roomId, setRoomId] = useState<string>("");
  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endDate, setEndDate] = useState("");
  const [endTime, setEndTime] = useState("");
  const [expectedAttendees, setExpectedAttendees] = useState("");
  const [selectedEquipment, setSelectedEquipment] = useState<EquipmentSelection[]>([]);
  const [notes, setNotes] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [priority, setPriority] = useState("normal");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: rooms } = useQuery<Room[]>({ queryKey: ["/api/rooms"] });
  const { data: equipment } = useQuery<Equipment[]>({ queryKey: ["/api/equipment"] });

  const selectedRoom = rooms?.find((r) => r.id === Number(roomId));

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/events", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      queryClient.invalidateQueries({ queryKey: ["/api/events/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/events/upcoming"] });
      toast({ title: "Wniosek złożony pomyślnie", description: "Twoje wydarzenie oczekuje na zatwierdzenie." });
      setLocation("/events");
    },
    onError: async (error: any) => {
      try {
        const errBody = await error.json?.();
        toast({ title: "Błąd", description: errBody?.message || "Nie udało się złożyć wniosku", variant: "destructive" });
      } catch {
        toast({ title: "Błąd", description: "Nie udało się złożyć wniosku", variant: "destructive" });
      }
    },
  });

  // Calculate days until event
  const daysUntilEvent = startDate
    ? Math.ceil(
        (new Date(`${startDate}T${startTime || "00:00"}`).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      )
    : null;
  const isDateTooSoon = daysUntilEvent !== null && daysUntilEvent < 7;

  const toggleEquipment = (eqId: number) => {
    setSelectedEquipment((prev) => {
      const existing = prev.find((e) => e.id === eqId);
      if (existing) return prev.filter((e) => e.id !== eqId);
      return [...prev, { id: eqId, quantity: 1 }];
    });
  };

  const updateEquipmentQty = (eqId: number, delta: number) => {
    setSelectedEquipment((prev) =>
      prev.map((e) => {
        if (e.id !== eqId) return e;
        const eq = equipment?.find((item) => item.id === eqId);
        const maxQty = eq?.totalQuantity ?? 1;
        const newQty = Math.max(1, Math.min(maxQty, e.quantity + delta));
        return { ...e, quantity: newQty };
      })
    );
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!title || title.length < 3) errs.title = "Min. 3 znaki";
    if (!description || description.length < 10) errs.description = "Min. 10 znaków";
    if (!organizer || organizer.length < 2) errs.organizer = "Podaj imię organizatora";
    if (!organizerEmail || !organizerEmail.includes("@")) errs.organizerEmail = "Podaj poprawny email";
    if (!category) errs.category = "Wybierz kategorię";
    if (!startDate || !startTime) errs.startDate = "Podaj datę i godzinę rozpoczęcia";
    if (!endDate || !endTime) errs.endDate = "Podaj datę i godzinę zakończenia";
    if (!expectedAttendees || Number(expectedAttendees) < 1) errs.expectedAttendees = "Min. 1 uczestnik";

    if (startDate && startTime && endDate && endTime) {
      const start = new Date(`${startDate}T${startTime}`);
      const end = new Date(`${endDate}T${endTime}`);
      if (end <= start) errs.endDate = "Zakończenie musi być po rozpoczęciu";
    }

    if (isDateTooSoon) {
      errs.startDate = "Wydarzenie musi być zaplanowane co najmniej 7 dni przed rozpoczęciem";
    }

    if (selectedRoom && Number(expectedAttendees) > selectedRoom.capacity) {
      errs.expectedAttendees = `Sala mieści max. ${selectedRoom.capacity} osób`;
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const startISO = new Date(`${startDate}T${startTime}`).toISOString();
    const endISO = new Date(`${endDate}T${endTime}`).toISOString();

    createMutation.mutate({
      title,
      description,
      organizer,
      organizerEmail,
      category,
      roomId: roomId ? Number(roomId) : null,
      startDate: startISO,
      endDate: endISO,
      expectedAttendees: Number(expectedAttendees),
      equipmentIds: JSON.stringify(selectedEquipment),
      notes: notes || null,
      isPublic,
      priority,
    });
  };

  // Get minimum date (7 days from now)
  const minDate = new Date();
  minDate.setDate(minDate.getDate() + 7);
  const minDateStr = minDate.toISOString().split("T")[0];

  return (
    <div className="p-6 space-y-6 overflow-y-auto h-full" data-testid="page-new-event">
      <div>
        <h1 className="text-xl font-semibold" data-testid="text-page-title">
          Nowy wniosek o wydarzenie
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Wypełnij formularz, aby złożyć wniosek o zorganizowanie wydarzenia
        </p>
      </div>

      {/* 7-day warning banner */}
      <Card className="border-amber-300 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/30">
        <CardContent className="p-4 flex items-start gap-3">
          <Shield className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
              Regulamin zgłoszeń
            </p>
            <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
              Wnioski o organizację wydarzeń muszą być składane co najmniej 7 dni przed planowanym terminem.
              Pozwala to na sprawne przygotowanie sali, sprzętu i koordynację logistyczną.
            </p>
          </div>
        </CardContent>
      </Card>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic info */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Info className="w-4 h-4" />
                  Informacje podstawowe
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="title">Tytuł wydarzenia *</Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="np. Hackathon AI 2026"
                    data-testid="input-title"
                  />
                  {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="description">Opis *</Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Opisz cel i zakres wydarzenia..."
                    rows={4}
                    data-testid="input-description"
                  />
                  {errors.description && <p className="text-xs text-destructive">{errors.description}</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="category">Kategoria *</Label>
                    <Select value={category} onValueChange={setCategory}>
                      <SelectTrigger data-testid="select-category">
                        <SelectValue placeholder="Wybierz kategorię" />
                      </SelectTrigger>
                      <SelectContent>
                        {EVENT_CATEGORIES.map((c) => (
                          <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.category && <p className="text-xs text-destructive">{errors.category}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="priority">Priorytet</Label>
                    <Select value={priority} onValueChange={setPriority}>
                      <SelectTrigger data-testid="select-priority">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Niski</SelectItem>
                        <SelectItem value="normal">Normalny</SelectItem>
                        <SelectItem value="high">Wysoki</SelectItem>
                        <SelectItem value="urgent">Pilny</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Date & Time */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Data i czas
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Data rozpoczęcia *</Label>
                    <Input
                      type="date"
                      value={startDate}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        if (!endDate) setEndDate(e.target.value);
                      }}
                      min={minDateStr}
                      data-testid="input-start-date"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Godzina rozpoczęcia *</Label>
                    <Input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      data-testid="input-start-time"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Data zakończenia *</Label>
                    <Input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      min={startDate || minDateStr}
                      data-testid="input-end-date"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Godzina zakończenia *</Label>
                    <Input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      data-testid="input-end-time"
                    />
                  </div>
                </div>
                {errors.startDate && <p className="text-xs text-destructive flex items-center gap-1"><AlertTriangle className="w-3 h-3" />{errors.startDate}</p>}
                {errors.endDate && <p className="text-xs text-destructive">{errors.endDate}</p>}

                {isDateTooSoon && startDate && (
                  <div className="flex items-start gap-2 p-3 rounded-md bg-destructive/10 text-destructive text-sm">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">Termin zbyt bliski</p>
                      <p className="text-xs mt-0.5">
                        Wydarzenie musi być zaplanowane co najmniej 7 dni wcześniej.
                        {daysUntilEvent !== null && daysUntilEvent >= 0 && ` Pozostało tylko ${daysUntilEvent} dni.`}
                      </p>
                    </div>
                  </div>
                )}

                {startDate && !isDateTooSoon && daysUntilEvent && daysUntilEvent >= 7 && (
                  <p className="text-xs text-muted-foreground">
                    Wydarzenie za {daysUntilEvent} dni
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Equipment */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Package className="w-4 h-4" />
                  Sprzęt (opcjonalnie)
                </CardTitle>
              </CardHeader>
              <CardContent>
                {equipment && equipment.length > 0 ? (
                  <div className="space-y-2">
                    {equipment.map((eq) => {
                      const selected = selectedEquipment.find((s) => s.id === eq.id);
                      return (
                        <div
                          key={eq.id}
                          className={`flex items-center justify-between py-2.5 px-3 rounded-md border cursor-pointer transition-colors ${
                            selected
                              ? "border-primary/30 bg-primary/5"
                              : "border-transparent bg-muted/50"
                          }`}
                          onClick={() => toggleEquipment(eq.id)}
                          data-testid={`equipment-item-${eq.id}`}
                        >
                          <div className="flex items-center gap-3">
                            <Checkbox
                              checked={!!selected}
                              onCheckedChange={() => toggleEquipment(eq.id)}
                              onClick={(e) => e.stopPropagation()}
                            />
                            <div>
                              <p className="text-sm font-medium">{eq.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {eq.description} &middot; Dostępne: {eq.totalQuantity} szt.
                              </p>
                            </div>
                          </div>
                          {selected && (
                            <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="h-6 w-6"
                                onClick={() => updateEquipmentQty(eq.id, -1)}
                              >
                                <Minus className="w-3 h-3" />
                              </Button>
                              <span className="text-sm font-medium w-6 text-center">{selected.quantity}</span>
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="h-6 w-6"
                                onClick={() => updateEquipmentQty(eq.id, 1)}
                              >
                                <Plus className="w-3 h-3" />
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Ładowanie sprzętu...</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Organizer */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Organizator
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="organizer">Imię/nazwa *</Label>
                  <Input
                    id="organizer"
                    value={organizer}
                    onChange={(e) => setOrganizer(e.target.value)}
                    placeholder="np. Koło Naukowe IT"
                    data-testid="input-organizer"
                  />
                  {errors.organizer && <p className="text-xs text-destructive">{errors.organizer}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="organizerEmail">Email kontaktowy *</Label>
                  <Input
                    id="organizerEmail"
                    type="email"
                    value={organizerEmail}
                    onChange={(e) => setOrganizerEmail(e.target.value)}
                    placeholder="email@cdv.pl"
                    data-testid="input-organizer-email"
                  />
                  {errors.organizerEmail && <p className="text-xs text-destructive">{errors.organizerEmail}</p>}
                </div>
              </CardContent>
            </Card>

            {/* Room */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Building2 className="w-4 h-4" />
                  Sala
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Wybierz salę</Label>
                  <Select value={roomId} onValueChange={setRoomId}>
                    <SelectTrigger data-testid="select-room">
                      <SelectValue placeholder="Wybierz salę" />
                    </SelectTrigger>
                    <SelectContent>
                      {rooms?.map((r) => (
                        <SelectItem key={r.id} value={String(r.id)}>
                          {r.name} ({getRoomTypeLabel(r.type)}, {r.capacity} os.)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedRoom && (
                  <div className="text-xs space-y-1.5 p-3 rounded-md bg-muted/50">
                    <p className="font-medium">{selectedRoom.name}</p>
                    <p className="text-muted-foreground">{selectedRoom.building}, piętro {selectedRoom.floor}</p>
                    <p className="text-muted-foreground">Pojemność: {selectedRoom.capacity} osób</p>
                    {(() => {
                      const am: string[] = JSON.parse(selectedRoom.amenities);
                      return am.length > 0 ? (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {am.map((a) => (
                            <Badge key={a} variant="secondary" className="text-[10px]">{a}</Badge>
                          ))}
                        </div>
                      ) : null;
                    })()}
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="expectedAttendees">Przewidywana liczba osób *</Label>
                  <Input
                    id="expectedAttendees"
                    type="number"
                    value={expectedAttendees}
                    onChange={(e) => setExpectedAttendees(e.target.value)}
                    placeholder="np. 50"
                    min={1}
                    data-testid="input-attendees"
                  />
                  {errors.expectedAttendees && <p className="text-xs text-destructive">{errors.expectedAttendees}</p>}
                </div>
              </CardContent>
            </Card>

            {/* Additional */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Dodatkowe</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="notes">Uwagi</Label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Dodatkowe wymagania..."
                    rows={3}
                    data-testid="input-notes"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="isPublic"
                    checked={isPublic}
                    onCheckedChange={(val) => setIsPublic(val === true)}
                    data-testid="checkbox-public"
                  />
                  <Label htmlFor="isPublic" className="text-sm">
                    Wydarzenie publiczne
                  </Label>
                </div>
              </CardContent>
            </Card>

            {/* Submit */}
            <Button
              type="submit"
              className="w-full"
              disabled={createMutation.isPending || isDateTooSoon}
              data-testid="button-submit"
            >
              {createMutation.isPending ? (
                "Składanie wniosku..."
              ) : (
                <>
                  <Send className="w-4 h-4 mr-1.5" />
                  Złóż wniosek
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
