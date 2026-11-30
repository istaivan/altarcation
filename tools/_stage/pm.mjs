if (has('pkg-malbolge/vm.wasm')) { const ex = await load2('pkg-malbolge/vm.wasm'); const src = fs.readFileSync(path.join(root, 'live/polyitch/pkg-malbolge/oracle.mb'));
  new Uint8Array(ex.memory.buffer, ex.mb_src_ptr(), src.length).set(src); const st = ex.mb_load(src.length); ex.mb_run(100000);
  const out = String.fromCharCode(...new Uint8Array(ex.memory.buffer, ex.mb_out_ptr(), ex.mb_out_len()));
  if (st !== 0 || out !== tw.ORACLE) fails.push(`malbolge_oracle load ${st} printed ${JSON.stringify(out)}`); ok('malbolge', ex.mb_steps()); console.log(`       malbolge oracle printed ${JSON.stringify(out)} in ${ex.mb_steps()} steps (halted ${ex.mb_halted()})`); }
