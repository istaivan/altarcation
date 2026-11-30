;; lyre.wat — the Lyre-String Pluck, by hand. (c) 2026 Douglas P. Stoothoff.
;; The copyright line on the title rides this string: a damped 1-D wave equation with fixed ends.
;;   u'[k] = (2u[k] - p[k] + c2 (u[k-1] + u[k+1] - 2u[k])) * damp ;  u'[0] = u'[n-1] = 0
;; Pulses travel, reflect inverted at the pegs, and cross. WAT's job: the arbitration language, every
;; f32 operation written in the same order as the JS twin (live/src/twins.js makeLyre) so they agree
;; bit for bit. Memory: u at 0, p at 1024, q at 2048 (f32 x 256 each).
(module
  (memory (export "memory") 1)
  (global $n (mut i32) (i32.const 128))
  (func (export "lyre_u") (result i32) (i32.const 0))
  (func (export "lyre_init") (param $len i32)
    (global.set $n (local.get $len))
    (memory.fill (i32.const 0) (i32.const 0) (i32.const 3072)))
  ;; add a triangular displacement of height amp and half-width w around index i (interior only)
  (func (export "lyre_pluck") (param $i i32) (param $amp f32) (param $w f32)
    (local $k i32) (local $d f32) (local $a i32)
    (local.set $k (i32.const 1))
    (block $done (loop $next
      (br_if $done (i32.ge_s (local.get $k) (i32.sub (global.get $n) (i32.const 1))))
      (local.set $d (f32.abs (f32.convert_i32_s (i32.sub (local.get $k) (local.get $i)))))
      (if (f32.lt (local.get $d) (local.get $w))
        (then
          (local.set $a (i32.shl (local.get $k) (i32.const 2)))
          (f32.store (local.get $a)
            (f32.add (f32.load (local.get $a))
              (f32.mul (local.get $amp) (f32.sub (f32.const 1) (f32.div (local.get $d) (local.get $w))))))))
      (local.set $k (i32.add (local.get $k) (i32.const 1)))
      (br $next))))
  (func (export "lyre_step") (param $c2 f32) (param $damp f32)
    (local $k i32) (local $a i32) (local $u f32) (local $lap f32) (local $last i32)
    (local.set $last (i32.sub (global.get $n) (i32.const 1)))
    (local.set $k (i32.const 1))
    (block $done (loop $next
      (br_if $done (i32.ge_s (local.get $k) (local.get $last)))
      (local.set $a (i32.shl (local.get $k) (i32.const 2)))
      (local.set $u (f32.load (local.get $a)))
      (local.set $lap (f32.sub
        (f32.add (f32.load (i32.sub (local.get $a) (i32.const 4))) (f32.load (i32.add (local.get $a) (i32.const 4))))
        (f32.mul (f32.const 2) (local.get $u))))
      (f32.store (i32.add (local.get $a) (i32.const 2048))
        (f32.mul
          (f32.add (f32.sub (f32.mul (f32.const 2) (local.get $u)) (f32.load (i32.add (local.get $a) (i32.const 1024))))
                   (f32.mul (local.get $c2) (local.get $lap)))
          (local.get $damp)))
      (local.set $k (i32.add (local.get $k) (i32.const 1)))
      (br $next)))
    ;; fixed ends
    (f32.store (i32.const 2048) (f32.const 0))
    (f32.store (i32.add (i32.const 2048) (i32.shl (local.get $last) (i32.const 2))) (f32.const 0))
    ;; p <- u ; u <- q
    (memory.copy (i32.const 1024) (i32.const 0) (i32.shl (global.get $n) (i32.const 2)))
    (memory.copy (i32.const 0) (i32.const 2048) (i32.shl (global.get $n) (i32.const 2))))
)
