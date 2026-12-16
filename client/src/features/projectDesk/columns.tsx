import { GridSummary } from './GridSummary';
import { GridStatus } from './GridStatus';
import type { ColDef, ICellRendererParams } from 'ag-grid-community';
import type { Project, ProjectStatus, Task } from '../../../../shared/contracts';
import type { TaskStatus } from '../../../../shared/taskRules';
import styles from './columns.module.css';
import { dateLabel, projectStatusLabels, taskStatusLabels } from './presentation';

const currency = new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 2,
});
const hours = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });

export const projectColumns: ColDef<Project>[] = [
    { field: 'id', headerName: '№', width: 65 },
    { field: 'name', headerName: 'Проект', minWidth: 240, flex: 2, cellClass: styles.name },
    {
        field: 'status',
        headerName: 'Статус',
        minWidth: 145,
        flex: 1,
        cellRenderer: ({ value }: ICellRendererParams<Project, ProjectStatus>) =>
            value ? (
                <GridStatus
                    label={projectStatusLabels[value]}
                    tone={
                        value === 'active' ? 'active' : value === 'completed' ? 'closed' : 'neutral'
                    }
                />
            ) : null,
    },
    {
        field: 'budget',
        headerName: 'Бюджет',
        minWidth: 140,
        flex: 1,
        valueFormatter: ({ value }) => (value == null ? '' : currency.format(Number(value))),
    },
    {
        field: 'startsOn',
        headerName: 'Начало',
        minWidth: 106,
        flex: 0.75,
        valueFormatter: ({ value }) => dateLabel(value),
    },
    { field: 'priority', headerName: 'Приоритет', width: 104 },
];

export const taskColumns: ColDef<Task>[] = [
    { field: 'id', headerName: '№', width: 65 },
    { field: 'title', headerName: 'Задача', minWidth: 238, flex: 2, cellClass: styles.name },
    {
        field: 'status',
        headerName: 'Статус',
        minWidth: 145,
        flex: 1,
        cellRenderer: ({ value }: ICellRendererParams<Task, TaskStatus>) =>
            value ? (
                <GridStatus
                    label={taskStatusLabels[value]}
                    tone={
                        value === 'in_progress' ? 'active' : value === 'done' ? 'closed' : 'neutral'
                    }
                />
            ) : null,
    },
    {
        field: 'estimateHours',
        headerName: 'Оценка, ч',
        minWidth: 115,
        flex: 0.85,
        valueFormatter: ({ value }) => (value == null ? '' : hours.format(Number(value))),
    },
    {
        field: 'dueOn',
        headerName: 'Срок',
        minWidth: 109,
        flex: 0.75,
        valueFormatter: ({ value }) => dateLabel(value),
    },
    { field: 'priority', headerName: 'Приоритет', width: 104 },
];

export const compactProjects: ColDef<Project>[] = [
    { field: 'id', headerName: '№', width: 58 },
    {
        field: 'name',
        headerName: 'Проект и статус',
        flex: 1,
        cellRenderer: ({ data }: ICellRendererParams<Project>) =>
            data && <GridSummary name={data.name} status={projectStatusLabels[data.status]} />,
    },
];

export const compactTasks: ColDef<Task>[] = [
    { field: 'id', headerName: '№', width: 58 },
    {
        field: 'title',
        headerName: 'Задача и статус',
        flex: 1,
        cellRenderer: ({ data }: ICellRendererParams<Task>) =>
            data && (
                <GridSummary
                    name={data.title}
                    status={taskStatusLabels[data.status] + ' · до ' + dateLabel(data.dueOn)}
                />
            ),
    },
];
