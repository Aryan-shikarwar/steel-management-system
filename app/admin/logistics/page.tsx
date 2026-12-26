"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Truck, Bell, ExternalLink, MapPin, ShieldCheck, AlertCircle } from "lucide-react";
import {
  createDispatch,
  getDispatches,
  getNotificationQueue,
  getVehicles,
  recordDispatchEvent,
  type DispatchRecord,
  type NotificationQueueRow,
  type VehicleRecord,
} from "@/lib/actions/logistics";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

export default function LogisticsPage() {
  const [vehicles, setVehicles] = useState<VehicleRecord[]>([]);
  const [dispatches, setDispatches] = useState<DispatchRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationQueueRow[]>([]);
  const [tab, setTab] = useState<"dispatches" | "vehicles" | "notifications">("dispatches");
  const [vehicleId, setVehicleId] = useState("");
  const [dest, setDest] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [feedback, setFeedback] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const load = async () => {
    const [v, d, n] = await Promise.all([getVehicles(), getDispatches(), getNotificationQueue()]);
    setVehicles(v);
    setDispatches(d);
    setNotifications(n);
    if (!vehicleId && v[0]) setVehicleId(v[0].id);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreateDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await createDispatch({
      vehicleId,
      destinationAddress: dest,
      totalWeightKg: Number(weightKg),
    });
    if (res.success) {
      setFeedback({ tone: "ok", text: `Dispatch ${res.dispatchNumber} created (Tracking: ${res.trackingCode}).` });
      setDest("");
      setWeightKg("");
      load();
    } else {
      setFeedback({ tone: "err", text: res.error || "Failed to create dispatch." });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-copper-dark dark:text-copper-light font-semibold">
            Dispatch &amp; Fleet
          </p>
          <h1 className="font-heading text-2xl font-extrabold text-graphite dark:text-white tracking-tight mt-1">
            Vehicles, Dispatch Tracking &amp; Notifications
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant={tab === "dispatches" ? "primary" : "outline"} onClick={() => setTab("dispatches")}>Dispatches</Button>
          <Button size="sm" variant={tab === "vehicles" ? "primary" : "outline"} onClick={() => setTab("vehicles")}>Vehicles</Button>
          <Button size="sm" variant={tab === "notifications" ? "primary" : "outline"} onClick={() => setTab("notifications")}>
            <Bell className="w-3.5 h-3.5 mr-1" /> Outbox ({notifications.length})
          </Button>
          <Link href="/track" className="inline-flex items-center px-3 h-8 rounded-sm border border-mist-border text-xs font-semibold hover:border-copper">
            Public Tracker <ExternalLink className="w-3 h-3 ml-1" />
          </Link>
        </div>
      </div>

      {feedback && (
        <div className={`px-4 py-3 rounded-sm border text-xs flex items-center gap-2 ${feedback.tone === "ok" ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-red-50 border-red-200 text-red-800"}`}>
          {feedback.tone === "ok" ? <ShieldCheck className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {tab === "dispatches" && (
        <div className="space-y-6">
          <form onSubmit={handleCreateDispatch} className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm p-5 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <Select
              label="Assigned Vehicle"
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              options={
                vehicles.length
                  ? vehicles.map((v) => ({ label: `${v.registration_number} (${v.max_payload_tonnes} MT)`, value: v.id }))
                  : [{ label: "No active vehicles", value: "" }]
              }
            />
            <Input label="Destination Address" required value={dest} onChange={(e) => setDest(e.target.value)} placeholder="Site / Industrial Area" />
            <Input label="Loaded Weight (kg)" required type="number" step="0.01" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} placeholder="e.g., 12500" />
            <Button type="submit" disabled={!vehicleId}>Create Dispatch</Button>
          </form>

          <div className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-mist-soft dark:bg-graphite-800 font-mono text-[10px] uppercase text-slate-500 text-left">
                <tr>
                  <th className="px-4 py-3">Dispatch / Tracking</th>
                  <th className="px-4 py-3">Vehicle & Destination</th>
                  <th className="px-4 py-3 text-right">Weight (kg)</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Milestone</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-mist-border dark:divide-graphite-700">
                {dispatches.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No dispatch manifests yet.</td></tr>
                ) : (
                  dispatches.map((d) => (
                    <tr key={d.id}>
                      <td className="px-4 py-3 font-mono">
                        <div className="font-semibold">{d.dispatch_number}</div>
                        <div className="text-[10px] text-copper-dark dark:text-copper-light">{d.tracking_code}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{d.vehicle_plate || "Vehicle"} · {d.driver_name || ""}</div>
                        <div className="text-[11px] text-slate-500 truncate max-w-xs">{d.destination_address}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono">{d.total_weight_kg.toLocaleString("en-IN")}</td>
                      <td className="px-4 py-3"><Badge variant={d.status === "delivered" ? "success" : "default"}>{d.status}</Badge></td>
                      <td className="px-4 py-3 text-right space-x-1">
                        {d.status === "draft" && (
                          <Button size="sm" variant="outline" onClick={async () => { await recordDispatchEvent({ dispatchId: d.id, eventType: "gate_out", locationNote: "Origin Yard" }); load(); }}>
                            Gate Out
                          </Button>
                        )}
                        {(d.status === "dispatched" || d.status === "in_transit") && (
                          <Button size="sm" onClick={async () => { await recordDispatchEvent({ dispatchId: d.id, eventType: "delivered", locationNote: "Customer Site" }); load(); }}>
                            <MapPin className="w-3 h-3 mr-1" /> Delivered
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "vehicles" && (
        <div className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-mist-soft dark:bg-graphite-800 font-mono text-[10px] uppercase text-slate-500 text-left">
              <tr>
                <th className="px-4 py-3">Registration</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Driver</th>
                <th className="px-4 py-3 text-right">Max Payload (MT)</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mist-border dark:divide-graphite-700">
              {vehicles.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No fleet vehicles registered yet.</td></tr>
              ) : (
                vehicles.map((v) => (
                  <tr key={v.id}>
                    <td className="px-4 py-3 font-mono font-semibold flex items-center gap-2"><Truck className="w-3.5 h-3.5 text-copper" />{v.registration_number}</td>
                    <td className="px-4 py-3 capitalize">{v.vehicle_type}</td>
                    <td className="px-4 py-3">{v.driver_name} · <span className="font-mono text-slate-500">{v.driver_phone}</span></td>
                    <td className="px-4 py-3 text-right font-mono">{v.max_payload_tonnes}</td>
                    <td className="px-4 py-3"><Badge variant={v.is_active ? "success" : "default"}>{v.is_active ? "Active" : "Inactive"}</Badge></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === "notifications" && (
        <div className="bg-white dark:bg-graphite-900 border border-mist-border dark:border-graphite-700 rounded-sm overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-mist-soft dark:bg-graphite-800 font-mono text-[10px] uppercase text-slate-500 text-left">
              <tr>
                <th className="px-4 py-3">Event & Channel</th>
                <th className="px-4 py-3">Recipient</th>
                <th className="px-4 py-3">Message Preview</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mist-border dark:divide-graphite-700">
              {notifications.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">Notification outbox is empty.</td></tr>
              ) : (
                notifications.map((n) => (
                  <tr key={n.id}>
                    <td className="px-4 py-3 font-mono">{n.event_type} <span className="text-slate-400">({n.channel})</span></td>
                    <td className="px-4 py-3 font-mono">{n.recipient}</td>
                    <td className="px-4 py-3 max-w-md truncate">{n.body}</td>
                    <td className="px-4 py-3"><Badge variant={n.status === "sent" ? "success" : n.status === "failed" ? "danger" : "warning"}>{n.status}</Badge></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
