import styles from './GridSummary.module.css';

export function GridSummary({ name, status }: { name: string; status: string }) {
    return (
        <div className={styles.summary}>
            <strong>{name}</strong>
            <span>{status}</span>
        </div>
    );
}
