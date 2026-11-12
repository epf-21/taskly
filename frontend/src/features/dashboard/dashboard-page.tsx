import { Plus, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button, EmptyState, ModalDelete } from "@/components/ui";
import {
  DashboardSkeleton,
  WorkspaceDialog,
  WorkspaceSection,
} from "@/features/workspaces/components";
import { getApiErrorMessage } from "@/lib/api/errors";
import { useCurrentUser } from "@/features/auth/hook/use-current-user";
import {
  useWorkspaces,
  useCreateWorkspace,
  useDeleteWorkspace,
  useUpdateWorkspace,
} from "@/features/workspaces/hooks/use-workspaces";
import type { Workspace } from "@/features/workspaces/workspace.types";
import { DashboardHeader } from "./components";

export const DashboardPage = () => {
  const { data: user } = useCurrentUser();
  const {
    data: workData,
    isLoading: isLoadingWork,
    isError: isErrorWork,
    refetch: refetchWork,
  } = useWorkspaces();
  const workspaces = useMemo(() => workData ?? [], [workData]);
  const [workspaceDialogOpen, setWorkspaceDialogOpen] = useState(false);
  const [editingWorkspace, setEditingWorkspace] = useState<Workspace | null>(
    null,
  );
  const [workspaceToDelete, setWorkspaceToDelete] = useState<Workspace | null>(
    null,
  );

  const createWorkspace = useCreateWorkspace();
  const updateWorkspace = useUpdateWorkspace();
  const deleteWorkspace = useDeleteWorkspace();

  const handleDeleteWorkspace = async () => {
    if (!workspaceToDelete) return;
    try {
      await deleteWorkspace.mutateAsync(workspaceToDelete.id);
      setWorkspaceToDelete(null);
      toast.success("Workspace deleted");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Unable to delete workspace"));
    }
  };

  if (isLoadingWork) {
    return <DashboardSkeleton />;
  }

  if (isErrorWork) {
    return (
      <EmptyState
        title="We couldn't load your workspaces"
        description="Check your connection and try again."
        action={
          <Button variant="secondary" onClick={() => refetchWork()}>
            <RefreshCw size={16} aria-hidden="true" /> Try again
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      <DashboardHeader
        user={user}
        onNewWorkspace={() => {
          setEditingWorkspace(null);
          setWorkspaceDialogOpen(true);
        }}
      />
      {workspaces.length === 0 ? (
        <EmptyState
          title="Create your first workspace"
          description="Workspaces keep your boards, members and tasks organized."
          action={
            <Button onClick={() => setWorkspaceDialogOpen(true)}>
              <Plus size={16} aria-hidden="true" /> Create workspace
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {workspaces.map((workspace) => (
            <WorkspaceSection
              key={workspace.id}
              workspace={workspace}
              canManage={
                workspace.role === "owner" || workspace.role === "admin"
              }
              canDelete={workspace.role === "owner"}
              onEditWorkspace={() => {
                setEditingWorkspace(workspace);
                setWorkspaceDialogOpen(true);
              }}
              onDeleteWorkspace={() => setWorkspaceToDelete(workspace)}
            />
          ))}
        </div>
      )}

      <WorkspaceDialog
        key={editingWorkspace?.id ?? "new-workspace"}
        open={workspaceDialogOpen}
        title={editingWorkspace ? "Edit workspace" : "Create workspace"}
        initialValues={
          editingWorkspace
            ? {
                name: editingWorkspace.name,
                description: editingWorkspace.description ?? "",
              }
            : undefined
        }
        onClose={() => setWorkspaceDialogOpen(false)}
        onSubmit={async (payload) => {
          if (editingWorkspace) {
            await updateWorkspace.mutateAsync({
              workspaceId: editingWorkspace.id,
              payload,
            });
          } else {
            await createWorkspace.mutateAsync(payload);
          }
        }}
      />
      {workspaceToDelete && (
        <ModalDelete
          open
          title="Delete workspace"
          description={`Are you sure you want to delete "${workspaceToDelete.name}"? This action cannot be undone.`}
          onClose={() => setWorkspaceToDelete(null)}
          onAccept={handleDeleteWorkspace}
        />
      )}
    </div>
  );
};
