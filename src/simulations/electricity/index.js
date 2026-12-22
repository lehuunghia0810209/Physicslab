import { mountCircuitWorkbench } from '../../pages/circuit-workbench.js';

/** The simulation and the Laboratory share one construction bench and solver; the simulation opens on the circuit diagram. */
export function mount(main, context) {
  const { progress } = context;
  const id = 'electric-circuits';
  progress.visit(id, 'Tự lắp và đo mạch điện một chiều');
  main.innerHTML = `<div class="page-heading"><div><p class="eyebrow">Điện học · lớp 11</p><h1>Mạch điện một chiều</h1><p>Vẽ sơ đồ, đóng công tắc, đặt đồng hồ đo, rồi xem chính mạch đó bằng vật thật.</p></div><a class="button" href="#/simulations">Thư viện mô phỏng</a></div><div id="circuit-construction-workbench"></div>`;
  const disposeWorkbench = mountCircuitWorkbench(main.querySelector('#circuit-construction-workbench'), {
    view: 'diagram',
    onState: snapshot => {
      context.activeSimulation = () => ({
        id,
        parameters: { componentCount: snapshot.bench.components.length, wireCount: snapshot.bench.wires.length },
        state: { time: 0, playing: snapshot.playing, rate: 1 },
        measurements: snapshot.measurements,
        graphs: []
      });
    },
    onRecord: () => progress.complete(id)
  });
  return () => { disposeWorkbench(); context.activeSimulation = null; };
}
