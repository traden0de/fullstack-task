import styles from './GridStatus.module.css';

export function GridStatus({ label, tone }: { label: string; tone: 'active' | 'closed' | 'neutral' }) {
    return <span className={styles.status + ' ' + styles[tone]}>{label}</span>;
}
