read_liberty $::env(LIB)

read_verilog $::env(NETLIST)
link_design $::env(TOP)

create_clock -name clk -period 10.0 [get_ports clk]

set_input_delay 0.1 -clock clk [get_ports -filter {direction == input && name != clk}]
set_output_delay 0.1 -clock clk [all_outputs]

# Standard STA report
report_checks -path_delay max -fields {slew cap input_pins} -digits 3
report_wns
report_tns

# ------------------------------------------------------------
# ChipPilot worst-path extraction
# ------------------------------------------------------------

set worst_path [lindex [get_timing_paths -delay_type max -max_paths 1] 0]

if {$worst_path ne ""} {

    set startpoint [get_property [get_property $worst_path startpoint] full_name]
    set endpoint   [get_property [get_property $worst_path endpoint] full_name]

    # IMPORTANT:
    # get_property $worst_path arrival returns the signed
    # timing-path arrival value (-6.550 in this case).
    #
    # The actual data arrival shown by report_checks is
    # available from the final timing point.
    set points [get_property $worst_path points]
    set last_point [lindex $points end]

    set arrival [get_property $last_point arrival]

    set required [get_property $worst_path required]
    set slack    [get_property $worst_path slack]

    puts "CHIPPILOT_WORST_PATH_STARTPOINT=$startpoint"
    puts "CHIPPILOT_WORST_PATH_ENDPOINT=$endpoint"
    puts "CHIPPILOT_WORST_PATH_ARRIVAL=$arrival"
    puts "CHIPPILOT_WORST_PATH_REQUIRED=$required"
    puts "CHIPPILOT_WORST_PATH_DELAY=$arrival"
    puts "CHIPPILOT_WORST_PATH_SLACK=$slack"
}
