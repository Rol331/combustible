import { useState } from "react";
import Button from "@/components/ui/button";
import { toast } from "react-hot-toast";
import { syncAllData } from "@/hooks/useTipos";
import { useAuth } from "@/context/AuthContext";

export function SyncManager() {
  const [isSyncing, setIsSyncing] = useState(false);
  const { isAuthenticated } = useAuth();

  const handleSync = async () => {
    try {
      setIsSyncing(true);
      await syncAllData();
      toast.success("Datos sincronizados correctamente");
    } catch (error) {
      console.error("Error al sincronizar datos:", error);
      toast.error("Error al sincronizar datos");
    } finally {
      setIsSyncing(false);
    }
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        onClick={handleSync}
        disabled={isSyncing}
        variant="secondary"
        size="sm"
      >
        {isSyncing ? "Sincronizando..." : "Sincronizar Datos"}
      </Button>
    </div>
  );
}
