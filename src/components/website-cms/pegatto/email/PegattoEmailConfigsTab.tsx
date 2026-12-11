'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  type PegattoEmailConfig,
  useDeletePegattoEmailConfigMutation,
  useGetPegattoEmailConfigsQuery,
} from '@/service/api/pegattoCmsApi';
import { getPegattoApiErrorMessage } from '../media/PegattoMediaPickerModal';
import { PegattoEmailConfigDrawer } from './PegattoEmailConfigDrawer';
import { PegattoTestEmailDialog } from './PegattoTestEmailDialog';

const SKELETON_ROWS = 4;

function formatSenderAddress(config: PegattoEmailConfig): string {
  const fromName = config.from_name?.trim();
  return fromName ? `${fromName} <${config.from_email}>` : config.from_email;
}

/** Pegatto SMTP email configurations table with CRUD drawer, test email dialog, and delete confirmation. */
export function PegattoEmailConfigsTab() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState<PegattoEmailConfig | null>(null);
  const [testingConfig, setTestingConfig] = useState<PegattoEmailConfig | null>(null);
  const [deletingConfig, setDeletingConfig] = useState<PegattoEmailConfig | null>(null);

  const { data, isLoading, isError, error, refetch } =
    useGetPegattoEmailConfigsQuery();
  const [deleteEmailConfig, { isLoading: isDeleting }] =
    useDeletePegattoEmailConfigMutation();

  const configs = data ?? [];

  function handleOpenCreate() {
    setEditingConfig(null);
    setDrawerOpen(true);
  }

  function handleOpenEdit(config: PegattoEmailConfig) {
    setEditingConfig(config);
    setDrawerOpen(true);
  }

  async function handleConfirmDelete() {
    const target = deletingConfig;
    if (!target) return;

    try {
      await deleteEmailConfig(target.id).unwrap();
      toast.success(`Deleted SMTP profile "${target.name}".`);
    } catch (err) {
      toast.error(getPegattoApiErrorMessage(err, 'Failed to delete SMTP profile.'));
    } finally {
      setDeletingConfig(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Manage encrypted SMTP profiles used for Pegatto alerts, newsletters, and partner notifications.
        </p>
        <Button
          type="button"
          onClick={handleOpenCreate}
          className="bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add SMTP Profile
        </Button>
      </div>

      {isLoading ? (
        <Card className="border-border bg-card">
          <CardContent className="p-4" aria-busy="true" aria-label="Loading SMTP configs">
            <div className="space-y-3">
              <Skeleton className="h-9 w-full" />
              {Array.from({ length: SKELETON_ROWS }).map((_, index) => (
                <Skeleton key={index} className="h-12 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      ) : isError ? (
        <Card className="border-destructive/40 bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              Unable to load SMTP configs
            </CardTitle>
            <CardDescription>
              {getPegattoApiErrorMessage(error, 'Failed to load SMTP profiles.')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              type="button"
              variant="outline"
              onClick={() => void refetch()}
              className="border-border text-foreground"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : configs.length === 0 ? (
        <Card className="border-border bg-card">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <Mail className="h-9 w-9 text-muted-foreground" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">No SMTP profiles configured</p>
              <p className="text-xs text-muted-foreground">
                Add an SMTP profile to enable outbound email delivery for the Pegatto website.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleOpenCreate}
              className="border-border text-foreground"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add SMTP Profile
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden border-border bg-card p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-border bg-muted/40 hover:bg-muted/40">
                <TableHead className="px-4 text-foreground">Profile</TableHead>
                <TableHead className="px-4 text-foreground">Purpose</TableHead>
                <TableHead className="px-4 text-foreground">Host:Port</TableHead>
                <TableHead className="px-4 text-foreground">Sender</TableHead>
                <TableHead className="px-4 text-foreground">Password</TableHead>
                <TableHead className="px-4 text-foreground">Status</TableHead>
                <TableHead className="px-4 text-right text-foreground">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {configs.map((cfg) => (
                <TableRow key={cfg.id} className="border-border">
                  <TableCell className="px-4 font-medium text-foreground">
                    <div className="flex flex-wrap items-center gap-2">
                      <span>{cfg.name}</span>
                      {cfg.is_default ? (
                        <Badge className="bg-primary text-[11px] text-primary-foreground">
                          Default
                        </Badge>
                      ) : null}
                    </div>
                  </TableCell>

                  <TableCell className="px-4">
                    <Badge variant="secondary" className="font-mono text-xs">
                      {cfg.purpose}
                    </Badge>
                  </TableCell>

                  <TableCell className="px-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-foreground">
                        {cfg.host}:{cfg.port}
                      </span>
                      {cfg.secure ? (
                        <Badge
                          variant="outline"
                          className="border-border font-mono text-[11px]"
                        >
                          TLS/SSL
                        </Badge>
                      ) : null}
                    </div>
                  </TableCell>

                  <TableCell className="px-4 text-sm text-foreground">
                    {formatSenderAddress(cfg)}
                  </TableCell>

                  <TableCell className="px-4">
                    {cfg.has_password ? (
                      <Badge variant="secondary" className="text-xs">
                        Encrypted ✓
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="border-border text-xs text-muted-foreground"
                      >
                        Not set
                      </Badge>
                    )}
                  </TableCell>

                  <TableCell className="px-4">
                    {cfg.is_active ? (
                      <Badge className="bg-primary text-xs text-primary-foreground">
                        Active
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-xs text-muted-foreground">
                        Inactive
                      </Badge>
                    )}
                  </TableCell>

                  <TableCell className="px-4 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setTestingConfig(cfg)}
                        className="border-border text-foreground"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        Send Test Email
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenEdit(cfg)}
                        className="border-border text-foreground"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDeletingConfig(cfg)}
                        className="border-border text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <PegattoEmailConfigDrawer
        open={drawerOpen}
        onOpenChange={(nextOpen) => {
          setDrawerOpen(nextOpen);
          if (!nextOpen) {
            setEditingConfig(null);
          }
        }}
        editingConfig={editingConfig}
      />

      <PegattoTestEmailDialog
        config={testingConfig}
        open={testingConfig !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setTestingConfig(null);
          }
        }}
      />

      <ConfirmDeleteDialog
        open={deletingConfig !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setDeletingConfig(null);
          }
        }}
        title="Delete SMTP Profile"
        description={
          deletingConfig
            ? `Are you sure you want to delete "${deletingConfig.name}"? This action cannot be undone.`
            : undefined
        }
        itemType="SMTP profile"
        isDeleting={isDeleting}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
