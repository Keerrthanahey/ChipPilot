read_liberty $::env(LIB)
read_verilog reports/fifo_netlist.v
link_design fifo

create_clock -name clk -period 10.0 [get_ports clk]

set_input_delay 0.1 -clock clk [get_ports {rst wr_en rd_en wdata}]
set_output_delay 0.1 -clock clk [get_ports {rdata full empty}]

report_checks -path_delay max -fields {slew cap input_pins} -digits 3
report_wns
report_tns
