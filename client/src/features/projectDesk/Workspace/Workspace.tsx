import { useState, useSyncExternalStore } from 'react';
import { FolderKanban, RotateCw } from 'lucide-react';
import { fetchProjects } from '../../../api';
import type { Project } from '../../../../../shared/contracts';
import { AsyncGrid } from '../../../components/AsyncGrid';
import { compactProjects, projectColumns } from '../columns';
import { ProjectTasks } from '../ProjectTasks';
import panelStyles from '../ProjectPanel.module.css';
import styles from './Workspace.module.css';

const numberFormat = new Intl.NumberFormat('ru-RU');

const narrow = matchMedia('(max-width: 700px)');
function subscribe(listener: () => void) {
    narrow.addEventListener('change', listener);
    return () => narrow.removeEventListener('change', listener);
}

export default function Workspace() {
    const mobile = useSyncExternalStore(subscribe, () => narrow.matches);
    const [expanded, setExpanded] = useState(false);
    const compact = mobile && !expanded;
    const [project, selectProject] = useState<Project>();
    const [total, setTotal] = useState<number>();
    const [revision, setRevision] = useState(0);
    return (
        <>
            <div className={styles.heading}>
                <div>
                    <h1>Проекты и задачи</h1>
                    <p>
                        {project
                            ? 'Выбран проект № ' + project.id + ' · ' + project.name
                            : 'Выберите проект для работы с задачами'}
                    </p>
                </div>
                {mobile && (
                    <button className="button secondary" onClick={() => setExpanded(!expanded)}>
                        {expanded ? 'Краткий вид' : 'Все столбцы'}
                    </button>
                )}
                <button
                    className="button secondary"
                    onClick={() => {
                        selectProject(undefined);
                        setTotal(undefined);
                        setRevision((value) => value + 1);
                    }}
                >
                    <RotateCw size={16} /> Обновить проекты
                </button>
            </div>

            <section className={panelStyles.card} aria-labelledby="projects-title">
                <header>
                    <span className={panelStyles.sectionIcon}>
                        <FolderKanban size={20} />
                    </span>
                    <div>
                        <h2 id="projects-title">Проекты</h2>
                        <p>
                            {compact
                                ? 'Выберите строку для просмотра задач'
                                : 'Бюджет, сроки и приоритет'}
                        </p>
                    </div>
                    {total !== undefined && (
                        <span className={panelStyles.count}>Всего {numberFormat.format(total)}</span>
                    )}
                </header>
                <AsyncGrid
                    key={revision}
                    compact={compact}
                    columns={compact ? compactProjects : projectColumns}
                    load={fetchProjects}
                    onSelect={selectProject}
                    onTotal={setTotal}
                    label="Таблица проектов"
                    empty="В реестре пока нет проектов."
                />
            </section>

            <ProjectTasks compact={compact} key={project?.id ?? 'unselected'} project={project} />
        </>
    );
}
