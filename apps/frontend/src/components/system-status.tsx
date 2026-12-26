import { Database, Monitor, RefreshCw, Server } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useHealth, useReadiness } from "@/hooks/use-health";

type Status = "online" | "offline" | "checking";

function StatusBadge({ status }: { status: Status }) {
  return (
    <Badge
      variant={status === "offline" ? "destructive" : status === "online" ? "default" : "secondary"}
    >
      {status}
    </Badge>
  );
}

export function SystemStatus() {
  const health = useHealth();
  const readiness = useReadiness();

  const backendStatus: Status = health.isPending
    ? "checking"
    : health.isError
      ? "offline"
      : "online";

  const databaseStatus: Status = readiness.isPending
    ? "checking"
    : readiness.isError
      ? "offline"
      : "online";

  const refresh = () => {
    void health.refetch();
    void readiness.refetch();
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">System Status</h2>

        <Button
          variant="outline"
          onClick={refresh}
          disabled={health.isFetching || readiness.isFetching}
        >
          <RefreshCw className="mr-2 size-4" />
          Refresh
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <Monitor className="size-5" />
            <CardTitle>Frontend</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <StatusBadge status="online" />
            <p className="text-sm text-muted-foreground">React, Vite, and shadcn/ui</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Server className="size-5" />
            <CardTitle>Backend</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <StatusBadge status={backendStatus} />
            <p className="text-sm text-muted-foreground">Hono and Node.js</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Database className="size-5" />
            <CardTitle>Database</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <StatusBadge status={databaseStatus} />
            <p className="text-sm text-muted-foreground">PostgreSQL and Drizzle ORM</p>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
