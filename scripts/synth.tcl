read_verilog $::env(RTL)
hierarchy -top $::env(TOP)
proc
opt
memory
opt
techmap
opt
dfflibmap -liberty $::env(LIB)
abc -liberty $::env(LIB)
clean
stat -liberty $::env(LIB)
write_verilog -noattr $::env(NETLIST)

