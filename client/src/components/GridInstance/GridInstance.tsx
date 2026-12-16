import { useMemo, useState } from 'react';
import { CircleAlert, LoaderCircle, RotateCw } from 'lucide-react';
import { AgGridReact } from 'ag-grid-react';
import {
    CellStyleModule,
    InfiniteRowModelModule,
    LocaleModule,
    ModuleRegistry,
    RowSelectionModule,
    themeQuartz,
} from 'ag-grid-community';
import type { ColDef, IDatasource, RowSelectionOptions } from 'ag-grid-community';
import { errorMessage } from '../../apiErrors';
import type { Page } from '../../../../shared/contracts';
import styles from './GridInstance.module.css';

ModuleRegistry.registerModules([
    CellStyleModule,
    InfiniteRowModelModule,
    RowSelectionModule,
    LocaleModule,
]);

const theme = themeQuartz.withParams({
    accentColor: '#5b50bc',
    borderColor: '#e2e6ef',
    backgroundColor: '#ffffff',
    foregroundColor: '#22314d',
    headerBackgroundColor: '#f5f6fa',
    headerTextColor: '#495972',
    selectedRowBackgroundColor: '#eae8fa',
    rowHoverColor: '#f2f1fc',
    wrapperBorder: false,
    wrapperBorderRadius: 0,
    spacing: 8,
    fontFamily: 'Segoe UI, Helvetica Neue, sans-serif',
    fontSize: 13,
    headerFontWeight: 650,
});

const defaultColDef = { sortable: false, filter: false, resizable: false, suppressMovable: true };
const locale = { loadingOoo: 'Загрузка…', noRowsToShow: 'Записей нет' };

export interface GridProps<T extends { id: number }> {
    columns: ColDef<T>[];
    load: (limit: number, offset: number, signal: AbortSignal) => Promise<Page<T>>;
    onSelect: (row: T | undefined) => void;
    label: string;
    empty: string;
    compact: boolean;
    onTotal?: (total: number) => void;
}

export function GridInstance<T extends { id: number }>({
    columns,
    load,
    onSelect,
    label,
    empty,
    compact,
    onTotal,
    retry,
}: GridProps<T> & { retry: () => void }) {
    const [state, setState] = useState<{ total?: number; error?: string }>({});
    const selection = useMemo<RowSelectionOptions<T>>(
        () => ({
            mode: 'singleRow',
            checkboxes: false,
            enableClickSelection: true,
        }),
        [],
    );
    const datasource = useMemo<IDatasource>(() => {
        const requests = new Set<AbortController>();
        return {
            getRows(params) {
                const controller = new AbortController();
                requests.add(controller);
                void load(params.endRow - params.startRow, params.startRow, controller.signal)
                    .then(
                        ({ items, total }) => {
                            if (controller.signal.aborted) return;
                            params.successCallback(items, total);
                            onTotal?.(total);
                            setState((previous) => ({ ...previous, total }));
                        },
                        (error: unknown) => {
                            if (controller.signal.aborted) return;
                            params.failCallback();
                            setState((previous) => ({ ...previous, error: errorMessage(error) }));
                        },
                    )
                    .finally(() => requests.delete(controller));
            },
            destroy() {
                for (const controller of requests) controller.abort();
                requests.clear();
            },
        };
    }, [load, onTotal]);

    return (
        <div className={styles.gridShell} role="region" aria-label={label}>
            <div className={styles.gridViewport}>
                <AgGridReact<T>
                    theme={theme}
                    columnDefs={columns}
                    defaultColDef={defaultColDef}
                    rowModelType="infinite"
                    datasource={datasource}
                    cacheBlockSize={25}
                    maxBlocksInCache={8}
                    maxConcurrentDatasourceRequests={2}
                    loading={false}
                    localeText={locale}
                    rowHeight={compact ? 60 : 39}
                    headerHeight={41}
                    rowSelection={selection}
                    getRowId={({ data }) => String(data.id)}
                    onSelectionChanged={(event) => onSelect(event.api.getSelectedRows()[0])}
                />
                {state.total === undefined && !state.error && (
                    <p className={styles.gridState} role="status">
                        <LoaderCircle className={styles.spin} size={19} /> Загрузка…
                    </p>
                )}
                {state.total === 0 && !state.error && (
                    <p className={styles.gridState} role="status">
                        {empty}
                    </p>
                )}
                {state.error && (
                    <div className={styles.gridState} role="alert">
                        <CircleAlert size={20} />
                        <span>{state.error}</span>
                        <button className="button secondary" onClick={retry}>
                            <RotateCw size={15} />
                            Повторить
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
