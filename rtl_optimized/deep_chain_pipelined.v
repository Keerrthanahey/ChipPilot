module deep_chain_pipelined (
    input         clk,
    input  [31:0] a,
    input  [31:0] b,
    input  [31:0] c,
    input  [31:0] d,
    input  [31:0] e,
    input  [31:0] f,
    output reg [31:0] y
);

reg [31:0] stage1;
reg [31:0] stage2;

always @(posedge clk) begin
    stage1 <= ((a + b) ^ c);
    stage2 <= ((stage1 + d) ^ e);
    y      <= stage2 + f;
end

endmodule
