module deep_datapath_original (
    input         clk,
    input  [31:0] a,
    input  [31:0] b,
    input  [31:0] c,
    input  [31:0] d,
    input  [31:0] e,
    input  [31:0] f,
    output reg [31:0] y
);

always @(posedge clk) begin
    y <= (((a + b) ^ c) + d) ^ e + f;
end

endmodule
