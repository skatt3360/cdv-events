import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Package } from "lucide-react";
import type { Equipment } from "@shared/schema";

const categoryColors: Record<string, string> = {
  audio: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  video: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  lighting: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  furniture: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  other: "bg-gray-100 text-gray-700 dark:bg-gray-900/40 dark:text-gray-300",
};

const categoryLabels: Record<string, string> = {
  audio: "Audio",
  video: "Wideo",
  lighting: "Oświetlenie",
  furniture: "Meble",
  other: "Inne",
};

export default function EquipmentPage() {
  const { data: equipment, isLoading } = useQuery<Equipment[]>({
    queryKey: ["/api/equipment"],
  });

  const grouped = equipment?.reduce(
    (acc, item) => {
      if (!acc[item.category]) acc[item.category] = [];
      acc[item.category].push(item);
      return acc;
    },
    {} as Record<string, Equipment[]>
  ) ?? {};

  return (
    <div className="p-6 space-y-6 overflow-y-auto h-full" data-testid="page-equipment">
      <div>
        <h1 className="text-xl font-semibold" data-testid="text-page-title">Sprzęt</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Katalog sprzętu dostępnego do rezerwacji na wydarzenia
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <Skeleton className="h-5 w-1/4 mb-3" />
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-3/4" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        Object.entries(grouped).map(([category, items]) => (
          <div key={category} className="space-y-3">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Badge variant="secondary" className={categoryColors[category] ?? ""}>
                {categoryLabels[category] ?? category}
              </Badge>
              <span className="text-xs text-muted-foreground font-normal">{items.length} pozycji</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {items.map((item) => (
                <Card key={item.id} data-testid={`card-equipment-${item.id}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-medium">{item.name}</h3>
                        {item.description && (
                          <p className="text-xs text-muted-foreground mt-1">{item.description}</p>
                        )}
                      </div>
                      <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center shrink-0">
                        <Package className="w-4 h-4 text-muted-foreground" />
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Dostępne</span>
                      <Badge variant="secondary">{item.totalQuantity} szt.</Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
