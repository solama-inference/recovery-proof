import Std

namespace Solama
-- One arbitrary bit string per packet. A full V3 packet has 8160 bits.
def parity {w : Nat} : List (BitVec w) -> BitVec w
  | [] => 0#w
  | x :: xs => x ^^^ parity xs

-- The intact packets occur on either side of one missing packet.
theorem isolate {w : Nat} (pre post : List (BitVec w)) (lost : BitVec w) :
    parity (pre ++ lost :: post) = lost ^^^ parity (pre ++ post) := by
  induction pre with
  | nil => simp [parity]
  | cons x xs ih =>
    simp only [List.cons_append, parity, ih]
    rw [← BitVec.xor_assoc, BitVec.xor_comm x lost, BitVec.xor_assoc]

theorem recoverOne {w : Nat} (pre post : List (BitVec w)) (lost : BitVec w) :
    parity (pre ++ lost :: post) ^^^ parity (pre ++ post) = lost := by
  rw [isolate, BitVec.xor_assoc, BitVec.xor_self, BitVec.xor_zero]

-- This assumes an intact parity packet and all other data unchanged.
theorem v3 (pre post : List (BitVec 8160)) (lost : BitVec 8160) :
    parity (pre ++ lost :: post) ^^^ parity (pre ++ post) = lost :=
  recoverOne pre post lost

#print axioms Solama.v3
end Solama
