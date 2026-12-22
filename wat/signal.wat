(module
  ;; Light time in hours per astronomical unit.
  (func (export "delay") (param $au f64) (result f64)
    local.get $au
    f64.const 499.004783836
    f64.mul
    f64.const 3600
    f64.div)
  ;; Two receivers one AU apart. Small-angle displacement in arcseconds.
  (func (export "parallax") (param $range f64) (result f64)
    f64.const 206264.80624709636 local.get $range f64.div)
  ;; Radial component of a three-dimensional velocity, positive receding.
  (func (export "radial") (param $x f64) (param $y f64) (param $z f64)
      (param $u f64) (param $v f64) (param $w f64) (result f64)
    local.get $x local.get $u f64.mul
    local.get $y local.get $v f64.mul f64.add
    local.get $z local.get $w f64.mul f64.add
    local.get $x local.get $x f64.mul
    local.get $y local.get $y f64.mul f64.add
    local.get $z local.get $z f64.mul f64.add f64.sqrt f64.div))
