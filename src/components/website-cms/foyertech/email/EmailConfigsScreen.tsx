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
  type CmsEmailConfig,
  useDeleteFoyertechEmailConfigMutation,
  useGetFoyertechEmailConfigsQuery,
} from '@/service/api/foyertechCmsApi';
import { CmsPageHeader } from '../CmsPageHeader';
import { EmailConfigDrawer } from './EmailConfigDrawer';
import { TestEmailDialog } from './TestEmailDialog';

const SKELETON_ROWS = 4;

function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!error || typeof error !== 'object') return fallback;
  if ('data' in error && error.data && typeof error.data === 'object') {
    const data = error.data as Record<string, unknown>;
    for (const key of ['detail', 'message', 'error']) {
      if (typeof data[key] === 'string' && data[key].trim()) {
        return data[key].trim();
      }
    }
  }
  if ('message' in error && typeof (error as { message?: unknown }).message === 'string') {
    const msg = (error as { message: string }).message.trim();
    if (msg) return msg;
  }
  return fallback;
}

export interface EmailConfigsScreenProps {
  embedded?: boolean;
}

/** SMTP email configuration management screen with table, drawer CRUD, test email, and delete confirmation. */
export function EmailConfigsScreen({ embedded = false }: EmailConfigsScreenProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState<CmsEmailConfig | null>(null);
  const [testingConfig, setTestingConfig] = useState<CmsEmailConfig | null>(null);
  const [deletingConfig, setDeletingConfig] = useState<CmsEmailConfig | null>(null);

  const { data, isLoading, isError, error, refetch } =
    useGetFoyertechEmailConfigsQuery();
  const [deleteEmailConfig, { isLoading: isDeleting }] =
    useDeleteFoyertechEmailConfigMutation();

  const configs = data ?? [];

  function handleOpenCreate() {
    setEditingConfig(null);
    setDrawerOpen(true);
  }

  function handleOpenEdit(config: CmsEmailConfig) {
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
      toast.error(getApiErrorMessage(err, 'Failed to delete SMTP profile.'));
    } finally {
      setDeletingConfig(null);
    }
  }

  return (
    <section className={embedded ? 'space-y-4' : 'space-y-6'}>
      {embedded ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Manage encrypted SMTP profiles used for website notifications, newsletters, and careers emails.
          </p>
          <Button
            type="button"
            onClick={handleOpenCreate}
            className="ml-auto bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            + Add SMTP Profile
          </Button>
        </div>
      ) : (
        <CmsPageHeader
          title="Email Configs"
          description="Manage encrypted SMTP profiles used for website notifications, newsletters, and careers emails."
          badge="email-configs"
          breadcrumbs={[
            { label: 'Website CMS' },
            { label: 'Foyertech Website', href: '/website-cms/foyertech/pages' },
            { label: 'Email Configs' },
          ]}
          actions={
            <Button
              type="button"
              onClick={handleOpenCreate}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              + Add SMTP Profile
            </Button>
          }
        />
      )}

      {isLoading ? (
        <Card className="border-border bg-card">
          <CardContent className="p-4" aria-busy="true" aria-label="Loading email configs">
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
              Unable to load email configs
            </CardTitle>
            <CardDescription>
              {getApiErrorMessage(error, 'Failed to load SMTP profiles.')}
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
                Add an SMTP profile to enable outbound email delivery for the Foyertech website.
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
              + Add SMTP Profile
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden border-border bg-card p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-border bg-muted/40 hover:bg-muted/40">
                <TableHead className="px-4 text-foreground">Name</TableHead>
                <TableHead className="px-4 text-foreground">Purpose</TableHead>
                <TableHead className="px-4 text-foreground">Host:Port</TableHead>
                <TableHead className="px-4 text-foreground">From Email</TableHead>
                <TableHead className="px-4 text-foreground">Password</TableHead>
                <TableHead className="px-4 text-foreground">Status</TableHead>
                <TableHead className="px-4 text-right text-foreground">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {configs.map((cfg) => (
                <TableRow key={cfg.id} className="border-border">
                  <TableCell className="px-4 font-medium text-foreground">
                    <div className="flex items-center gap-2">
                      <span>{cfg.name}</span>
                      {cfg.is_default ? (
                        <Badge className="bg-primary text-primary-foreground text-[11px]">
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
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-foreground">
                        {cfg.host}:{cfg.port}
                      </span>
                      {cfg.secure ? (
                        <Badge variant="outline" className="border-border font-mono text-[11px]">
                          SSL
                        </Badge>
                      ) : null}
                    </div>
                  </TableCell>

                  <TableCell className="px-4">
                    <div className="flex flex-col">
                      <span className="text-sm text-foreground">{cfg.from_email}</span>
                      {cfg.from_name ? (
                        <span className="text-xs text-muted-foreground">{cfg.from_name}</span>
                      ) : null}
                    </div>
                  </TableCell>

                  <TableCell className="px-4">
                    {cfg.has_password ? (
                      <Badge variant="secondary" className="text-xs">
                        Encrypted ✓
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="border-border text-xs text-muted-foreground">
                        Not set
                      </Badge>
                    )}
                  </TableCell>

                  <TableCell className="px-4">
                    {cfg.is_active ? (
                      <Badge className="bg-primary text-primary-foreground text-xs">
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
                        Test Email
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

      <EmailConfigDrawer
        open={drawerOpen}
        onOpenChange={(nextOpen) => {
          setDrawerOpen(nextOpen);
          if (!nextOpen) {
            setEditingConfig(null);
          }
        }}
        editingConfig={editingConfig}
      />

      <TestEmailDialog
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
    </section>
  );
}
