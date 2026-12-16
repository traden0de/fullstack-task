import { CircleHelp, Database, FolderKanban, Layers3 } from 'lucide-react';
import { lazy, Suspense, useSyncExternalStore } from 'react';
import styles from './App.module.css';

const Workspace = lazy(() => import('./features/projectDesk/Workspace'));

const pages = [
    { href: '#projects', label: 'Проекты и задачи', icon: FolderKanban },
    { href: '#guide', label: 'Как работать', icon: CircleHelp },
    { href: '#data', label: 'О данных', icon: Database },
];

function subscribe(onChange: () => void) {
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
}

export function App() {
    const hash = useSyncExternalStore(subscribe, () => window.location.hash);
    const page = pages.find((item) => item.href === hash) ?? pages[0];
    const active = page?.href ?? '#projects';

    return (
        <div className={styles.layout}>
            <a
                className="skip"
                href="#main"
                onClick={(event) => {
                    event.preventDefault();
                    document.getElementById('main')?.focus();
                }}
            >
                К основному содержимому
            </a>
            <aside className={styles.rail}>
                <a className={styles.brand} href="#projects">
                    <span>
                        <Layers3 size={22} />
                    </span>
                    <strong>Проектный офис</strong>
                </a>
                <nav className={styles.nav} aria-label="Основная навигация">
                    {pages.map(({ href, label, icon: Icon }) => (
                        <a
                            key={href}
                            href={href}
                            aria-current={active === href ? 'page' : undefined}
                        >
                            <Icon size={18} />
                            {label}
                        </a>
                    ))}
                </nav>
            </aside>

            <div className={styles.workspace}>
                <header className={styles.top}>
                    <span>Проектный офис</span>
                    <span className={styles.divider}>/</span>
                    <strong>{page?.label}</strong>
                </header>
                <main className={styles.main} id="main" tabIndex={-1}>
                    {active === '#projects' ? (
                        <Suspense fallback={<p role="status">Открываем реестр…</p>}>
                            <Workspace />
                        </Suspense>
                    ) : active === '#guide' ? (
                        <article className={styles.guide}>
                            <h1>Как работать</h1>
                            <ol>
                                <li>
                                    Выберите строку в таблице проектов, чтобы увидеть связанные
                                    задачи.
                                </li>
                                <li>
                                    Нажмите «Добавить запись» и заполните поля. Задача будет
                                    привязана к выбранному проекту.
                                </li>
                                <li>
                                    Выберите задачу в нижней таблице, чтобы изменить или удалить её.
                                </li>
                            </ol>
                            <p>
                                С помощью клавиатуры перейдите к таблице клавишей Tab, перемещайтесь
                                стрелками и выбирайте строку пробелом.
                            </p>
                            <a className="button primary" href="#projects">
                                К проектам и задачам
                            </a>
                        </article>
                    ) : (
                        <article className={styles.guide}>
                            <h1>О данных</h1>
                            <p>
                                Реестр содержит демонстрационные проекты и задачи. У каждой задачи
                                есть проект, статус, плановая дата, оценка трудозатрат и приоритет.
                            </p>
                            <p>
                                Приоритет оценивается по шкале от 1 до 5. Пятый уровень обозначает
                                самый высокий приоритет.
                            </p>
                            <p>
                                Проекты подгружаются блоками по мере прокрутки. Изменения задач
                                сохраняются в PostgreSQL.
                            </p>
                            <a className="button primary" href="#projects">
                                К проектам и задачам
                            </a>
                        </article>
                    )}
                </main>
            </div>
        </div>
    );
}
