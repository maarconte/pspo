import type { CSSProperties, ReactNode } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { FileSpreadsheet, FileText, GripVertical, Layers, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Module } from '../../types/module.types';
import { useQuestionsStore } from '../../../../stores/useQuestionsStore';
import { getFormationLabel, getFormationValue } from '../../../../utils/helpers/formationLabel';
import './style.scss';

interface ModulesTableProps {
  modules: Module[];
  onEdit: (module: Module) => void;
  onToggleStatus: (module: Module) => void;
  onDelete: (module: Module, isEmpty: boolean) => void;
  onImportCsv: (module: Module) => void;
  /** Downloads the Excel template to import questions into this module. */
  onDownloadTemplate: (module: Module) => void;
  onAddQuestion: (module: Module) => void;
  onReorder: (orderedIds: string[]) => void;
  togglingModuleId?: string | null;
}

const formatPdfSize = (bytes?: number): string => {
  if (!bytes) return '';
  const mo = bytes / (1024 * 1024);
  return `${mo.toFixed(1)} Mo`;
};

const SortableRow = ({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) => {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id });

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    position: 'relative',
    zIndex: isDragging ? 1 : undefined,
  };

  return (
    <tr ref={setNodeRef} style={style} className={isDragging ? 'modules-table__row--dragging' : undefined}>
      <td className="modules-table__drag-cell">
        <button
          type="button"
          ref={setActivatorNodeRef}
          className="modules-table__drag-handle"
          title={`Déplacer ${title}`}
          aria-label={`Déplacer ${title}`}
          {...attributes}
          {...listeners}
        >
          <GripVertical size={16} />
        </button>
      </td>
      {children}
    </tr>
  );
};

export const ModulesTable = ({
  modules,
  onEdit,
  onToggleStatus,
  onDelete,
  onImportCsv,
  onDownloadTemplate,
  onAddQuestion,
  onReorder,
  togglingModuleId,
}: ModulesTableProps) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const ids = modules.map((m) => m.id);
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from === -1 || to === -1) return;
    onReorder(arrayMove(ids, from, to));
  };

  const allQuestions = useQuestionsStore((s) => s.allQuestions);

  const getLinkedQuestionCount = (module: Module) =>
    allQuestions.filter((q) => getFormationLabel(q.type) === module.title).length;

  if (modules.length === 0) {
    return (
      <div className="modules-table__empty">
        <Layers size={40} strokeWidth={1.2} />
        <p>Aucun module pour le moment.</p>
        <span>Cliquez sur "Add module" pour créer le premier module.</span>
      </div>
    );
  }

  return (
    <div className="modules-table">
      <div className="modules-table__wrapper">
        <table className="modules-table__table">
          <colgroup>
            <col style={{ width: '40px' }} />
            <col style={{ width: '15%' }} />
            <col style={{ width: '11%' }} />
            <col style={{ width: '12%' }} />
            <col style={{ width: '9%' }} />
            <col style={{ width: '9%' }} />
            <col style={{ width: '10%' }} />
            <col style={{ width: '10%' }} />
            <col style={{ width: '10%' }} />
            <col style={{ width: '14%' }} />
          </colgroup>
          <thead>
            <tr>
              <th aria-label="Ordre" />
              <th>Title</th>
              <th>Statut</th>
              <th>Nbr quizz terminé</th>
              <th>Duration</th>
              <th>Nbr question</th>
              <th>Questions en base</th>
              <th>% to success</th>
              <th>PDF</th>
              <th>Actions</th>
            </tr>
          </thead>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={modules.map((m) => m.id)} strategy={verticalListSortingStrategy}>
          <tbody>
            {modules.map((module) => {
              const linkedQuestionCount = getLinkedQuestionCount(module);
              const isEmpty = linkedQuestionCount === 0;

              return (
              <SortableRow key={module.id} id={module.id} title={module.title}>
                <td className="modules-table__title">{module.title}</td>
                <td>
                  <button
                    type="button"
                    className={`badge modules-table__status-btn ${
                      module.isActive ? 'badge--active' : 'badge--inactive'
                    }`}
                    onClick={() => onToggleStatus(module)}
                    disabled={togglingModuleId === module.id}
                    title={`Basculer le statut de ${module.title}`}
                  >
                    {module.isActive ? 'Actived' : 'Desactived'}
                  </button>
                </td>
                <td>{module.completedCount || '-'}</td>
                <td>{module.quizDuration}</td>
                <td>{module.questionCount}</td>
                <td>
                  <Link
                    to={`/admin?module=${encodeURIComponent(getFormationValue(module.title))}`}
                    className="modules-table__question-count-link"
                    title={`Voir les questions de ${module.title}`}
                  >
                    {linkedQuestionCount}
                  </Link>
                </td>
                <td>{module.minSuccessPercent}%</td>
                <td>
                  {module.pdfUrl ? (
                    <a
                      href={module.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="modules-table__pdf-link"
                      title={`Ouvrir le PDF de ${module.title}`}
                    >
                      <FileText size={16} />
                      {module.pdfSizeBytes ? (
                        <span>{formatPdfSize(module.pdfSizeBytes)}</span>
                      ) : null}
                    </a>
                  ) : (
                    <span className="modules-table__pdf-none">(none)</span>
                  )}
                </td>
                <td>
                  <div className="modules-table__actions">
                    <button
                      type="button"
                      className="modules-table__edit-btn"
                      onClick={() => onDownloadTemplate(module)}
                      title={`Download the question template for ${module.title}`}
                      aria-label={`Download the question template for ${module.title}`}
                    >
                      <FileSpreadsheet size={16} />
                    </button>
                    <button
                      type="button"
                      className="modules-table__edit-btn"
                      onClick={() => onImportCsv(module)}
                      title={`Import questions (Excel or CSV) for ${module.title}`}
                    >
                      <Upload size={16} />
                    </button>
                    <button
                      type="button"
                      className="modules-table__edit-btn"
                      onClick={() => onAddQuestion(module)}
                      title={`Ajouter une question à ${module.title}`}
                    >
                      <Plus size={16} />
                    </button>
                    <button
                      type="button"
                      className="modules-table__edit-btn"
                      onClick={() => onEdit(module)}
                      title={`Éditer ${module.title}`}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className="modules-table__delete-btn"
                      onClick={() => onDelete(module, isEmpty)}
                      title={`Supprimer ${module.title}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </SortableRow>
              );
            })}
          </tbody>
          </SortableContext>
          </DndContext>
        </table>
      </div>
    </div>
  );
};
