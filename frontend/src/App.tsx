import { createSignal, onMount, For } from 'solid-js';
import { GetDrives } from '../wailsjs/go/main/App';

// Definimos la interfaz TypeScript para tipar la respuesta de Go
interface Drive {
  letter: string;
  totalSpace: number;
  freeSpace: number;
  usedSpace: number;
  usedPercent: number;
}

function App() {
  const [drives, setDrives] = createSignal<Drive[]>([]);
  const [loading, setLoading] = createSignal<boolean>(true);

  const fetchStorageData = async () => {
    setLoading(true);
    try {
      // Llamada directa al puente de Go
      const data = await GetDrives();
      setDrives(data || []);
    } catch (err) {
      console.error("Error leyendo discos desde el backend:", err);
    } finally {
      setLoading(false);
    }
  };

  onMount(() => {
    fetchStorageData();
  });

  // Formateador optimizado de bytes a capacidades legibles (GB, TB)
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div class="min-h-screen bg-slate-950 text-slate-100 font-sans p-8">
      {/* Header Corporativo de la Suite */}
      <header class="flex items-center justify-between border-b border-slate-800 pb-4 mb-8">
        <div class="flex items-center space-x-3">
          <div class="h-8 w-8 bg-blue-600 rounded flex items-center justify-center font-bold text-white tracking-wider text-sm shadow-lg shadow-blue-600/30下">
            A
          </div>
          <div>
            <h1 class="text-xl font-bold tracking-tight">ARCYNTRAR <span class="text-blue-500 text-sm font-mono tracking-widest ml-1">TRACE</span></h1>
            <p class="text-xs text-slate-400">Storage Radar & Disk Analyzer</p>
          </div>
        </div>
        <button 
          onClick={fetchStorageData}
          class="bg-slate-900 hover:bg-slate-800 border border-slate-700 px-4 py-2 rounded text-xs font-medium transition-all active:scale-95"
        >
          Scan Drives
        </button>
      </header>

      {/* Grid de Almacenamiento */}
      <main>
        {loading() ? (
          <div class="text-center py-12 text-slate-500 font-mono text-sm animate-pulse">
            Querying native storage systems via Go...
          </div>
        ) : (
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <For each={drives()}>
              {(drive) => (
                <div class="bg-slate-900/60 border border-slate-800 rounded-xl p-5 backdrop-blur-sm shadow-xl hover:border-slate-700 transition-all">
                  <div class="flex justify-between items-start mb-4">
                    <div class="flex items-center space-x-3">
                      <span class="text-2xl font-bold text-blue-500 bg-blue-500/10 h-11 w-11 rounded-lg flex items-center justify-center border border-blue-500/20">
                        {drive.letter.replace('\\', '')}
                      </span>
                      <div>
                        <h3 class="font-semibold text-sm text-slate-200">Volume</h3>
                        <p class="text-xs text-slate-500 font-mono">{formatBytes(drive.freeSpace)} free</p>
                      </div>
                    </div>
                    <span class="text-xs font-mono text-slate-400 bg-slate-800 px-2 py-1 rounded">
                      {drive.usedPercent.toFixed(1)}%
                    </span>
                  </div>

                  {/* Barra de Progreso */}
                  <div class="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden mb-3">
                    <div 
                      class="bg-blue-600 h-full rounded-full transition-all duration-500 shadow-md shadow-blue-600/50"
                      style={{ width: `${drive.usedPercent}%` }}
                    />
                  </div>

                  <div class="flex justify-between text-[11px] font-mono text-slate-400">
                    <span>Used: {formatBytes(drive.usedSpace)}</span>
                    <span>Total: {formatBytes(drive.totalSpace)}</span>
                  </div>
                </div>
              )}
            </For>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;