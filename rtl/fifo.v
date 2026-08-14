module fifo (
    input         clk,
    input         rst,
    input         wr_en,
    input         rd_en,
    input  [31:0] wdata,
    output reg [31:0] rdata,
    output        full,
    output        empty
);

reg [31:0] mem [0:15];
reg [3:0]  wr_ptr;
reg [3:0]  rd_ptr;
reg [4:0]  count;

assign full  = (count == 5'd16);
assign empty = (count == 5'd0);

always @(posedge clk) begin
    if (rst) begin
        wr_ptr <= 4'd0;
        rd_ptr <= 4'd0;
        count  <= 5'd0;
        rdata  <= 32'd0;
    end
    else begin
        case ({wr_en && !full, rd_en && !empty})
            2'b10: begin
                mem[wr_ptr] <= wdata;
                wr_ptr <= wr_ptr + 1'b1;
                count <= count + 1'b1;
            end

            2'b01: begin
                rdata <= mem[rd_ptr];
                rd_ptr <= rd_ptr + 1'b1;
                count <= count - 1'b1;
            end

            2'b11: begin
                mem[wr_ptr] <= wdata;
                wr_ptr <= wr_ptr + 1'b1;
                rdata <= mem[rd_ptr];
                rd_ptr <= rd_ptr + 1'b1;
            end

            default: begin
            end
        endcase
    end
end

endmodule
