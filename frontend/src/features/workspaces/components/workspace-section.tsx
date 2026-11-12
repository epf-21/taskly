import { useState } from "react";
import {
  useArchiveBoard,
  useBoards,
  useCreateBoard,
  useUpdateBoard,
} from "@/features/boards/hooks/use-boards";
import {
  ChevronDown,
  ChevronRight,
  FolderKanban,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button, EmptyState, ModalDelete, Skeleton } from "@/components/ui";
import { BoardCard, BoardDialog } from "@/features/boards/components";
import type { Board } from "@/features/boards/board.types";
import type { Workspace } from "../workspace.types";
import { getApiErrorMessage } from "@/lib/api/errors";

interface Props {
  workspace: Workspace;
  canManage: boolean;
  canDelete: boolean;
  onEditWorkspace: () => void;
  onDeleteWorkspace: () => void;
}

export const WorkspaceSection = ({
  workspace,
  canManage,
  canDelete,
  onEditWorkspace,
  onDeleteWorkspace,
}: Props) => {
  const [expanded, setExpanded] = useState(true);
  const createBoard = useCreateBoard(workspace.id);
  const updateBoard = useUpdateBoard(workspace.id);
  const archiveBoard = useArchiveBoard(workspace.id);

  const { data: boards, isLoading, isError, refetch } = useBoards(workspace.id);
  const [boardDialogOpen, setBoardDialogOpen] = useState(false);
  const [editingBoard, setEditingBoard] = useState<Board | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Board | null>(null);

  const handleEditBoard = (board: Board) => {
    setEditingBoard(board);
    setBoardDialogOpen(true);
  };

  const handleArchiveBoard = async (board: Board) => {
    try {
      await archiveBoard.mutateAsync(board.id);
      setArchiveTarget(null);
      toast.success("Board archived");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Unable to archive board"));
    }
  };

  const handleSubmit = async (payload: {
    name: string;
    description?: string;
  }) => {
    try {
      if (editingBoard) {
        await updateBoard.mutateAsync({
          boardId: editingBoard.id,
          payload,
        });
        toast.success("Board saved");
      } else {
        await createBoard.mutateAsync(payload);
        toast.success("Board created");
      }
      setBoardDialogOpen(false);
      setEditingBoard(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Unable to save board"));
    }
  };

  return (
    <section className="rounded-xl border border-taskly bg-taskly-surface">
      <div className="flex items-center justify-between gap-3 border-b border-taskly px-5 py-4">
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-label={
            expanded ? `Collapse ${workspace.name}` : `Expand ${workspace.name}`
          }
          className="flex flex-1 cursor-pointer items-center gap-3 rounded-lg px-1 py-1 text-left transition-colors hover:bg-taskly-surface-muted"
        >
          {expanded ? (
            <ChevronDown
              size={18}
              aria-hidden="true"
              className="text-taskly-subtle"
            />
          ) : (
            <ChevronRight
              size={18}
              aria-hidden="true"
              className="text-taskly-subtle"
            />
          )}
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-taskly-brand-soft text-taskly-brand">
            <FolderKanban size={17} aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-base font-semibold text-taskly-foreground">
              {workspace.name}
            </span>
            <span className="text-[11px] text-taskly-subtle">
              {workspace.role}
            </span>
          </span>
        </button>
        <div className="flex items-center gap-1">
          {canManage && (
            <button
              type="button"
              onClick={() => {
                setEditingBoard(null);
                setBoardDialogOpen(true);
              }}
              className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-taskly bg-taskly-surface px-3 text-xs font-medium text-taskly-muted transition-colors hover:border-taskly-strong hover:bg-taskly-surface-muted hover:text-taskly-foreground"
            >
              <Plus size={14} aria-hidden="true" /> New board
            </button>
          )}
          {(canManage || canDelete) && (
            <details className="relative">
              <summary
                aria-label={`Workspace actions for ${workspace.name}`}
                className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-lg text-taskly-subtle transition-colors hover:bg-taskly-surface-muted hover:text-taskly-foreground"
              >
                <MoreHorizontal size={17} aria-hidden="true" />
              </summary>
              <div className="absolute right-0 top-10 z-20 min-w-40 rounded-lg border border-taskly-strong bg-taskly-surface p-1 shadow-xl shadow-black/40">
                {canManage && (
                  <button
                    type="button"
                    onClick={onEditWorkspace}
                    className="flex w-full cursor-pointer items-center gap-2 whitespace-nowrap rounded-md px-2 py-1.5 text-left text-xs text-taskly-foreground hover:bg-taskly-surface-muted"
                  >
                    <Pencil size={13} aria-hidden="true" /> Edit workspace
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={onDeleteWorkspace}
                    className="flex w-full cursor-pointer items-center gap-2 whitespace-nowrap rounded-md px-2 py-1.5 text-left text-xs text-taskly-danger hover:bg-danger/10"
                  >
                    <Trash2 size={13} aria-hidden="true" /> Delete workspace
                  </button>
                )}
              </div>
            </details>
          )}
        </div>
      </div>
      {expanded && (
        <div className="border-t border-taskly px-5 py-4">
          {isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
            </div>
          ) : isError ? (
            <EmptyState
              title="Boards unavailable"
              description="Try loading this workspace again."
              action={
                <Button variant="secondary" onClick={() => refetch()}>
                  Try again
                </Button>
              }
            />
          ) : !boards || boards.length === 0 ? (
            <EmptyState
              title="No boards yet"
              description="Create a board to start organizing tasks."
              action={
                canManage ? (
                  <Button
                    onClick={() => {
                      setEditingBoard(null);
                      setBoardDialogOpen(true);
                    }}
                  >
                    <Plus size={16} aria-hidden="true" /> Create board
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {boards.map((board) => (
                <BoardCard
                  key={board.id}
                  board={board}
                  canManage={canManage}
                  onEdit={() => handleEditBoard(board)}
                  onArchive={() => setArchiveTarget(board)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <BoardDialog
        key={editingBoard?.id ?? "new-board"}
        open={boardDialogOpen}
        title={editingBoard ? "Edit board" : "Create board"}
        initialValues={
          editingBoard
            ? {
                name: editingBoard.name,
                description: editingBoard.description ?? "",
              }
            : undefined
        }
        onClose={() => {
          setBoardDialogOpen(false);
          setEditingBoard(null);
        }}
        onSubmit={handleSubmit}
      />
      {archiveTarget && (
        <ModalDelete
          open
          title="Archive board"
          description={`Are you sure you want to archive "${archiveTarget.name}"? Its tasks will no longer appear in active boards.`}
          acceptLabel="Archive"
          onClose={() => setArchiveTarget(null)}
          onAccept={() => handleArchiveBoard(archiveTarget)}
        />
      )}
    </section>
  );
};
