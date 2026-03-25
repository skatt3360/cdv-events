import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Building2, Users, MapPin, Layers } from "lucide-react";
import type { Room } from "@shared/schema";
import { getRoomTypeLabel } from "@/lib/constants";

const roomTypeIcons: Record<string, string> = {
  auditorium: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  lecture_hall: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  conference: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300",
  lab: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  outdoor: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
};

export default function Rooms() {
  const { data: rooms, isLoading } = useQuery<Room[]>({
    queryKey: ["/api/rooms"],
  });

  return (
    <div className="p-6 space-y-5 overflow-y-auto h-full" data-testid="page-rooms">
      <div>
        <h1 className="text-xl font-semibold" data-testid="text-page-title">Sale</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Dostępne sale i przestrzenie w kampusie CDV
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <Skeleton className="h-5 w-3/4 mb-3" />
                <Skeleton className="h-4 w-1/2 mb-2" />
                <Skeleton className="h-4 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rooms?.map((room) => {
            const amenities: string[] = JSON.parse(room.amenities);
            const typeColor = roomTypeIcons[room.type] ?? "bg-gray-100 text-gray-700";
            return (
              <Card key={room.id} className="hover-elevate" data-testid={`card-room-${room.id}`}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-medium text-sm">{room.name}</h3>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3" />
                        {room.building}
                      </p>
                    </div>
                    <Badge variant="secondary" className={`text-[11px] shrink-0 ${typeColor}`}>
                      {getRoomTypeLabel(room.type)}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {room.capacity} osób
                    </span>
                    <span className="flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5" />
                      Piętro {room.floor}
                    </span>
                  </div>

                  {amenities.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {amenities.map((a) => (
                        <Badge key={a} variant="secondary" className="text-[10px]">{a}</Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
